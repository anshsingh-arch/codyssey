from __future__ import annotations

from typing import Any, Dict, Optional
from fastapi import APIRouter, Depends, File, Form, Query, UploadFile

from app.db.database import get_db
from app.services import storage_service
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/storage", tags=["Supabase File Storage"])


@router.get("/status")
async def storage_status():
    return {
        "configured": storage_service.is_storage_configured(),
        "avatars_bucket": storage_service.settings.SUPABASE_AVATARS_BUCKET,
        "private_bucket": storage_service.settings.SUPABASE_PRIVATE_BUCKET,
    }


@router.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    category: storage_service.FileCategory = Form(default="document"),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    data = await file.read()
    return await storage_service.upload_user_file(
        db,
        current_user,
        category=category,
        filename=file.filename or "upload.bin",
        content_type=file.content_type or "application/octet-stream",
        data=data,
    )


@router.get("/files")
async def list_files(
    category: Optional[str] = Query(default=None),
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    items = await storage_service.list_user_files(db, current_user, category=category)
    return {"items": items, "total": len(items)}


@router.get("/files/{file_id}/signed-url")
async def get_signed_url(
    file_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await storage_service.get_file_signed_url(db, current_user, file_id)


@router.delete("/files/{file_id}")
async def remove_file(
    file_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await storage_service.delete_user_file(db, current_user, file_id)
