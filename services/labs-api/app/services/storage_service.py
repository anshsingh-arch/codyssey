"""Supabase Storage service for validated persistent uploads and signed URLs.

- Uses `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` strictly on the Render backend.
- Enforces strict MIME whitelists, file-size caps, safe object paths, and per-user ownership.
- Falls back cleanly when Supabase Storage is unconfigured locally so tests & local dev work.
"""
from __future__ import annotations

from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Literal, Optional
import uuid

import httpx

from app.core.config import settings
from app.core.exceptions import AppException
from app.core.http_client import http_pool

FileCategory = Literal["avatar", "notes_pdf", "report_card", "audio", "document"]

AVATAR_MIMES = {"image/png", "image/jpeg", "image/webp"}
PRIVATE_MIMES = {
    "application/pdf",
    "audio/webm",
    "audio/mpeg",
    "audio/wav",
    "text/plain",
    "text/markdown",
}

MAX_AVATAR_BYTES = 2 * 1024 * 1024  # 2 MB
MAX_PRIVATE_BYTES = 10 * 1024 * 1024  # 10 MB


def is_storage_configured() -> bool:
    return bool(
        (settings.SUPABASE_URL or "").strip()
        and (settings.SUPABASE_SERVICE_ROLE_KEY or "").strip()
    )


def _sanitize_filename(filename: str) -> str:
    base = (filename or "file").split("/")[-1].split("\\")[-1]
    clean = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    return (clean or "asset")[:80]


def _service_headers(content_type: Optional[str] = None) -> Dict[str, str]:
    key = settings.SUPABASE_SERVICE_ROLE_KEY.strip()
    headers = {
        "Authorization": f"Bearer {key}",
        "apikey": key,
    }
    if content_type:
        headers["Content-Type"] = content_type
    return headers


def validate_upload(
    category: FileCategory,
    content_type: str,
    size_bytes: int,
) -> tuple[str, bool]:
    """Validate MIME type & size; return `(bucket_name, is_public)`."""
    clean_mime = (content_type or "application/octet-stream").split(";")[0].strip().lower()
    if size_bytes <= 0:
        raise AppException(400, "Uploaded file is empty.", "EMPTY_FILE")

    if category == "avatar":
        if clean_mime not in AVATAR_MIMES:
            raise AppException(
                400,
                "Avatar must be a PNG, JPEG, or WebP image.",
                "INVALID_FILE_TYPE",
            )
        if size_bytes > MAX_AVATAR_BYTES:
            raise AppException(413, "Avatar image exceeds the 2 MB size limit.", "FILE_TOO_LARGE")
        return settings.SUPABASE_AVATARS_BUCKET, True

    if clean_mime not in PRIVATE_MIMES:
        raise AppException(
            400,
            "Unsupported file type. Allowed: PDF, audio (webm/mp3/wav), TXT, or Markdown.",
            "INVALID_FILE_TYPE",
        )
    if size_bytes > MAX_PRIVATE_BYTES:
        raise AppException(413, "File exceeds the 10 MB size limit.", "FILE_TOO_LARGE")
    return settings.SUPABASE_PRIVATE_BUCKET, False


async def upload_user_file(
    db: Any,
    user: Dict[str, Any],
    *,
    category: FileCategory,
    filename: str,
    content_type: str,
    data: bytes,
) -> Dict[str, Any]:
    bucket, is_public = validate_upload(category, content_type, len(data))
    clean_mime = (content_type or "application/octet-stream").split(";")[0].strip().lower()
    safe_name = _sanitize_filename(filename)
    file_id = f"file_{uuid.uuid4().hex[:12]}"
    user_id = str(user["id"])
    object_path = f"{user_id}/{category}/{file_id}_{safe_name}"

    public_url: Optional[str] = None
    signed_url: Optional[str] = None
    storage_backend = "local_metadata"

    if is_storage_configured():
        base_url = settings.SUPABASE_URL.strip().rstrip("/")
        upload_url = f"{base_url}/storage/v1/object/{bucket}/{object_path}"
        client = http_pool.get_client()
        try:
            resp = await client.post(
                upload_url,
                content=data,
                headers={
                    **_service_headers(clean_mime),
                    "x-upsert": "true",
                },
                timeout=20.0,
            )
            if resp.status_code not in (200, 201):
                raise AppException(
                    502,
                    f"Supabase Storage upload failed ({resp.status_code}).",
                    "STORAGE_UPLOAD_FAILED",
                )
            storage_backend = "supabase_storage"
            if is_public:
                public_url = f"{base_url}/storage/v1/object/public/{bucket}/{object_path}"
            else:
                signed_url = await create_signed_download_url(bucket, object_path, expires_in=600)
        except httpx.HTTPError as exc:
            raise AppException(
                502,
                f"Could not reach Supabase Storage: {exc}",
                "STORAGE_UNAVAILABLE",
            ) from exc

    now = datetime.now(timezone.utc).isoformat()
    record = {
        "id": file_id,
        "user_id": user_id,
        "bucket": bucket,
        "storage_path": object_path,
        "filename": safe_name,
        "content_type": clean_mime,
        "size_bytes": len(data),
        "category": category,
        "is_public": is_public,
        "storage_backend": storage_backend,
        "public_url": public_url,
        "created_at": now,
    }
    await db["user_files"].insert_one(record)

    if category == "avatar" and public_url:
        await db["users"].update_one({"id": user_id}, {"$set": {"avatar_url": public_url}})

    return {
        **record,
        "download_url": public_url or signed_url,
    }


async def create_signed_download_url(
    bucket: str,
    object_path: str,
    *,
    expires_in: int = 600,
) -> Optional[str]:
    if not is_storage_configured():
        return None
    base_url = settings.SUPABASE_URL.strip().rstrip("/")
    sign_endpoint = f"{base_url}/storage/v1/object/sign/{bucket}/{object_path}"
    client = http_pool.get_client()
    resp = await client.post(
        sign_endpoint,
        json={"expiresIn": max(60, min(expires_in, 3600))},
        headers=_service_headers("application/json"),
        timeout=10.0,
    )
    if resp.status_code != 200:
        raise AppException(502, "Failed to generate signed download URL.", "STORAGE_SIGN_FAILED")
    payload = resp.json()
    rel = payload.get("signedURL") or payload.get("signedUrl") or ""
    if rel.startswith("http"):
        return rel
    return f"{base_url}/storage/v1{rel if rel.startswith('/') else '/' + rel}"


async def list_user_files(
    db: Any,
    user: Dict[str, Any],
    category: Optional[str] = None,
) -> List[Dict[str, Any]]:
    filt: Dict[str, Any] = {"user_id": str(user["id"])}
    if category:
        filt["category"] = category
    docs = await db["user_files"].find(filt).sort("created_at", -1).to_list(length=50)
    return [{k: v for k, v in d.items() if k != "_id"} for d in docs]


async def get_file_signed_url(
    db: Any,
    user: Dict[str, Any],
    file_id: str,
) -> Dict[str, Any]:
    doc = await db["user_files"].find_one({"id": file_id, "user_id": str(user["id"])})
    if not doc:
        raise AppException(404, "File not found.", "FILE_NOT_FOUND")
    if doc.get("is_public") and doc.get("public_url"):
        return {"id": file_id, "url": doc["public_url"], "expires_in": None}
    url = await create_signed_download_url(doc["bucket"], doc["storage_path"], expires_in=600)
    return {"id": file_id, "url": url, "expires_in": 600}


async def delete_user_file(
    db: Any,
    user: Dict[str, Any],
    file_id: str,
) -> Dict[str, str]:
    doc = await db["user_files"].find_one({"id": file_id, "user_id": str(user["id"])})
    if not doc:
        raise AppException(404, "File not found.", "FILE_NOT_FOUND")

    if is_storage_configured() and doc.get("storage_backend") == "supabase_storage":
        base_url = settings.SUPABASE_URL.strip().rstrip("/")
        del_url = f"{base_url}/storage/v1/object/{doc['bucket']}/{doc['storage_path']}"
        client = http_pool.get_client()
        try:
            await client.delete(del_url, headers=_service_headers(), timeout=10.0)
        except httpx.HTTPError:
            pass

    await db["user_files"].delete_one({"id": file_id, "user_id": str(user["id"])})
    return {"status": "deleted", "id": file_id}
