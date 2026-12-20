from __future__ import annotations

from datetime import datetime, timedelta, timezone
import logging
import threading
from time import monotonic
from typing import Any, Dict, List, Optional
import bcrypt
import httpx
from jose import jwt, JWTError
from app.core.config import settings

logger = logging.getLogger("codyssey.security")

_JWKS_TTL_SECONDS = 900.0
_JWKS_REFRESH_COOLDOWN_SECONDS = 30.0
_jwks_lock = threading.Lock()
_jwks_cache: Dict[str, Any] = {
    "url": "",
    "keys": [],
    "fetched_at": 0.0,
    "last_attempt": 0.0,
}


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


def _supabase_jwks_url() -> str:
    base = (settings.SUPABASE_URL or "").strip().rstrip("/")
    if not base:
        return ""
    return f"{base}/auth/v1/.well-known/jwks.json"


def _fetch_supabase_jwks(force_refresh: bool = False) -> List[Dict[str, Any]]:
    jwks_url = _supabase_jwks_url()
    if not jwks_url:
        return []

    now = monotonic()
    with _jwks_lock:
        same_url = _jwks_cache["url"] == jwks_url
        fresh = same_url and (now - _jwks_cache["fetched_at"]) < _JWKS_TTL_SECONDS
        if fresh and _jwks_cache["keys"] and not force_refresh:
            return list(_jwks_cache["keys"])
        within_cooldown = (
            same_url
            and (now - _jwks_cache["last_attempt"]) < _JWKS_REFRESH_COOLDOWN_SECONDS
        )
        if within_cooldown and (force_refresh or not _jwks_cache["keys"]):
            return list(_jwks_cache["keys"])
        _jwks_cache["url"] = jwks_url
        _jwks_cache["last_attempt"] = now

    try:
        resp = httpx.get(jwks_url, timeout=4.0)
        resp.raise_for_status()
        payload = resp.json()
        keys = payload.get("keys") if isinstance(payload, dict) else []
        if not isinstance(keys, list):
            keys = []
        with _jwks_lock:
            _jwks_cache["url"] = jwks_url
            _jwks_cache["keys"] = keys
            _jwks_cache["fetched_at"] = monotonic()
        return list(keys)
    except Exception as exc:
        logger.warning("Failed to fetch Supabase JWKS from %s: %s", jwks_url, exc)
        with _jwks_lock:
            return list(_jwks_cache["keys"]) if _jwks_cache["url"] == jwks_url else []


def _verify_supabase_jwks(token: str, alg: str, kid: Optional[str]) -> Optional[Dict[str, Any]]:
    supa_base = (settings.SUPABASE_URL or "").strip().rstrip("/")
    if not supa_base:
        return None
    issuer = f"{supa_base}/auth/v1"

    keys = _fetch_supabase_jwks(force_refresh=False)
    candidates = [k for k in keys if (not kid or k.get("kid") == kid)]
    if not candidates and kid:
        keys = _fetch_supabase_jwks(force_refresh=True)
        candidates = [k for k in keys if k.get("kid") == kid]

    for jwk_dict in candidates:
        try:
            payload = jwt.decode(
                token,
                jwk_dict,
                algorithms=[alg],
                audience="authenticated",
                issuer=issuer,
            )
            if payload.get("sub"):
                payload["_provider"] = "supabase"
                return payload
        except JWTError:
            continue
    return None


def decode_access_token(token: str) -> Optional[str]:
    """Decode local Codyssey JWT OR verified Supabase Auth JWT and return subject ID."""
    claims = decode_token_claims(token)
    if not claims:
        return None
    sub = claims.get("sub")
    return str(sub) if sub else None


def decode_token_claims(token: str) -> Optional[Dict[str, Any]]:
    """Verify a Bearer JWT against local HS256, Supabase HS256, or Supabase asymmetric JWKS (ES256/RS256)."""
    if not token:
        return None

    try:
        header = jwt.get_unverified_header(token)
    except JWTError:
        return None

    alg = str(header.get("alg") or "").upper()
    kid = header.get("kid")

    # 1. Supabase asymmetric signing keys (ES256 / RS256 via project JWKS)
    if alg in ("ES256", "RS256"):
        return _verify_supabase_jwks(token, alg, str(kid) if kid else None)

    # 2. Local Codyssey HS256 JWT
    if alg == settings.JWT_ALGORITHM.upper():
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

    # 3. Supabase Auth legacy HS256 JWT (issued by Supabase GoTrue)
    supa_secret = (settings.SUPABASE_JWT_SECRET or "").strip()
    if supa_secret and alg == "HS256":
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
