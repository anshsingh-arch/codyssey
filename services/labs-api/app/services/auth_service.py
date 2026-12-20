from datetime import datetime, timezone
from typing import Any, Dict, Optional
import uuid
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.core.cache import ttl_cache
from app.core.exceptions import ConflictException, UnauthorizedException
from app.core.security import (
    create_access_token,
    decode_token_claims,
    get_password_hash,
    verify_password,
)
from app.db.database import get_db
from app.schemas.auth import TokenResponse, UserLogin, UserPublic, UserRegister

bearer_scheme = HTTPBearer(auto_error=False)


def _to_user_public(doc: Dict[str, Any]) -> UserPublic:
    return UserPublic(
        id=doc["id"],
        username=doc["username"],
        email=doc["email"],
        full_name=doc["full_name"],
        avatar_initials=doc.get("avatar_initials", doc["full_name"][:2].upper()),
        role=doc.get("role", "student"),
        level=doc.get("level", 1),
        xp=doc.get("xp", 0),
        streak_days=doc.get("streak_days", 0),
        created_at=doc["created_at"],
    )


async def register_user(db: Any, payload: UserRegister) -> TokenResponse:
    existing_email = await db["users"].find_one({"email": payload.email.lower()})
    if existing_email:
        raise ConflictException("An account with this email already exists")
    existing_username = await db["users"].find_one({"username": payload.username})
    if existing_username:
        raise ConflictException("This username is already taken")

    user_id = f"usr_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    initials = "".join(part[0].upper() for part in payload.full_name.split()[:2]) or "ST"
    user_doc = {
        "id": user_id,
        "username": payload.username,
        "email": payload.email.lower(),
        "full_name": payload.full_name,
        "avatar_initials": initials,
        "password_hash": get_password_hash(payload.password),
        "role": "student",
        "level": 1,
        "xp": 0,
        "streak_days": 1,
        "created_at": now,
    }
    await db["users"].insert_one(user_doc)
    await db["user_progress"].insert_one(
        {
            "user_id": user_id,
            "solved_problem_ids": [],
            "attempted_problem_ids": [],
            "completed_lab_ids": [],
            "completed_project_ids": [],
            "xp": 0,
            "level": 1,
            "streak_days": 1,
            "updated_at": now,
        }
    )
    await db["leaderboard_entries"].insert_one(
        {
            "user_id": user_id,
            "username": payload.username,
            "full_name": payload.full_name,
            "avatar_initials": initials,
            "level": 1,
            "xp": 0,
            "problems_solved": 0,
            "streak_days": 1,
        }
    )
    ttl_cache.invalidate("leaderboard:top25")

    token = create_access_token(user_id)
    return TokenResponse(access_token=token, user=_to_user_public(user_doc))


async def login_user(db: Any, payload: UserLogin) -> TokenResponse:
    user_doc = await db["users"].find_one({"email": payload.email.lower()})
    if not user_doc or not verify_password(payload.password, user_doc["password_hash"]):
        raise UnauthorizedException("Invalid email or password")

    token = create_access_token(user_doc["id"])
    return TokenResponse(access_token=token, user=_to_user_public(user_doc))


async def _ensure_supabase_user_provisioned(
    db: Any, claims: Dict[str, Any]
) -> Dict[str, Any]:
    """Idempotently provision a Codyssey profile/progress/leaderboard row for a verified Supabase Auth user."""
    user_id = str(claims["sub"])
    existing = await db["users"].find_one({"id": user_id})
    if existing:
        return existing

    email = str(claims.get("email") or f"{user_id[:12]}@codyssey.local").lower()
    existing_by_email = await db["users"].find_one({"email": email})
    if existing_by_email:
        # Link existing Codyssey account to Supabase UUID without deleting user data
        await db["users"].update_one(
            {"id": existing_by_email["id"]},
            {"$set": {"supabase_uid": user_id}},
        )
        existing_by_email["supabase_uid"] = user_id
        return existing_by_email

    meta = claims.get("user_metadata") if isinstance(claims.get("user_metadata"), dict) else {}
    full_name = str(meta.get("full_name") or meta.get("name") or email.split("@")[0] or "Codyssey Learner").strip()[:80]
    raw_handle = str(meta.get("username") or email.split("@")[0] or f"learner_{user_id[:6]}")
    base_username = "".join(ch for ch in raw_handle.lower() if ch.isalnum() or ch in ("_", "-"))[:24] or f"user_{user_id[:6]}"
    username = base_username
    if await db["users"].find_one({"username": username}):
        username = f"{base_username[:18]}_{user_id[:5]}"

    app_meta = claims.get("app_metadata") if isinstance(claims.get("app_metadata"), dict) else {}
    app_role = str(app_meta.get("role") or "").strip().lower()
    safe_role = app_role if app_role in ("student", "mentor", "admin") else "student"

    now = datetime.now(timezone.utc)
    initials = "".join(part[0].upper() for part in full_name.split()[:2]) or "CL"
    user_doc = {
        "id": user_id,
        "supabase_uid": user_id,
        "username": username,
        "email": email,
        "full_name": full_name,
        "avatar_initials": initials,
        "password_hash": "",
        "auth_provider": "supabase",
        "role": safe_role,
        "level": 1,
        "xp": 0,
        "streak_days": 1,
        "created_at": now,
    }
    await db["users"].insert_one(user_doc)
    await db["user_progress"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "user_id": user_id,
                "solved_problem_ids": [],
                "attempted_problem_ids": [],
                "completed_lab_ids": [],
                "completed_project_ids": [],
                "xp": 0,
                "level": 1,
                "streak_days": 1,
                "updated_at": now,
            }
        },
        upsert=True,
    )
    await db["leaderboard_entries"].update_one(
        {"user_id": user_id},
        {
            "$set": {
                "user_id": user_id,
                "username": username,
                "full_name": full_name,
                "avatar_initials": initials,
                "level": 1,
                "xp": 0,
                "problems_solved": 0,
                "streak_days": 1,
            }
        },
        upsert=True,
    )
    ttl_cache.invalidate("leaderboard:top25", "leaderboard:raw_entries")
    return user_doc


async def resolve_user_from_token(db: Any, token: str) -> Optional[Dict[str, Any]]:
    claims = decode_token_claims(token)
    if not claims or not claims.get("sub"):
        return None
    sub = str(claims["sub"])
    if claims.get("_provider") == "supabase":
        user_doc = await db["users"].find_one({"supabase_uid": sub})
        if user_doc:
            return user_doc
        return await _ensure_supabase_user_provisioned(db, claims)
    return await db["users"].find_one({"id": sub})


async def get_current_user_optional(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    db = get_db()
    if credentials and credentials.credentials:
        user_doc = await resolve_user_from_token(db, credentials.credentials)
        if user_doc:
            return user_doc
        raise UnauthorizedException("Invalid or expired authentication token")

    # Default seeded student session for immediate exploration when no token is provided
    default_user = await db["users"].find_one({"id": "usr_student_01"})
    if default_user:
        return default_user
    raise UnauthorizedException("No active student session found")


async def require_authenticated_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    """Strict auth dependency for sensitive storage uploads or private user operations."""
    if not credentials or not credentials.credentials:
        raise UnauthorizedException("Authentication required. Please sign in.")
    db = get_db()
    user_doc = await resolve_user_from_token(db, credentials.credentials)
    if not user_doc:
        raise UnauthorizedException("Invalid or expired authentication token")
    return user_doc
