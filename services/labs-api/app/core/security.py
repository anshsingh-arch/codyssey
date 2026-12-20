from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional
import bcrypt
from jose import jwt, JWTError
from app.core.config import settings


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8")[:72],
            hashed_password.encode("utf-8"),
        )
    except ValueError:
        return False


def get_password_hash(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8")[:72], salt).decode("utf-8")


def create_access_token(subject: str, expires_delta: Optional[timedelta] = None) -> str:
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    payload = {"sub": subject, "exp": expire}
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Optional[str]:
    """Decode local Codyssey JWT OR verified Supabase Auth JWT and return subject ID."""
    claims = decode_token_claims(token)
    if not claims:
        return None
    sub = claims.get("sub")
    return str(sub) if sub else None


def decode_token_claims(token: str) -> Optional[Dict[str, Any]]:
    """Verify a Bearer JWT against local HS256 secret first, then Supabase Auth JWT secret."""
    if not token:
        return None

    # 1. Local Codyssey HS256 JWT
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
            options={"verify_aud": False},
        )
        if payload.get("sub"):
            payload["_provider"] = "local"
            return payload
    except JWTError:
        pass

    # 2. Supabase Auth HS256 JWT (issued by Supabase GoTrue)
    supa_secret = (settings.SUPABASE_JWT_SECRET or "").strip()
    if supa_secret:
        try:
            payload = jwt.decode(
                token,
                supa_secret,
                algorithms=["HS256"],
                audience="authenticated",
            )
            if payload.get("sub"):
                payload["_provider"] = "supabase"
                return payload
        except JWTError:
            pass

    return None
