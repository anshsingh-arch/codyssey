"""In-memory sliding-window API rate limiter middleware for Render production safety.

Protects both general endpoints and expensive AI / code-execution / upload endpoints
without requiring an external Redis server on single-instance deployments.
"""
from __future__ import annotations

from collections import defaultdict, deque
import os
from threading import Lock
from time import monotonic
from typing import Deque, Dict, Tuple

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings

AI_AND_EXEC_PREFIXES = (
    "/api/v1/mentor/chat",
    "/api/v1/reverse-classroom/sessions",
    "/api/v1/courses/generate",
    "/api/v1/execute",
    "/api/v1/submissions",
    "/api/v1/storage/upload",
)

EXEMPT_PATHS = ("/health", "/docs", "/openapi.json", "/redoc")


class SlidingWindowRateLimiter:
    def __init__(self) -> None:
        self._lock = Lock()
        self._buckets: Dict[str, Deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: float = 60.0) -> Tuple[bool, int]:
        now = monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._buckets[key]
            while q and q[0] <= cutoff:
                q.popleft()
            if len(q) >= limit:
                retry_after = max(1, int(window_seconds - (now - q[0])))
                return False, retry_after
            q.append(now)
            # Periodic cleanup to bound memory under high unique IP cardinality
            if len(self._buckets) > 4096:
                stale = [k for k, dq in self._buckets.items() if not dq or dq[-1] <= cutoff]
                for k in stale[:1024]:
                    del self._buckets[k]
            return True, 0


rate_limiter = SlidingWindowRateLimiter()


def _client_key(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        ip = forwarded.split(",")[0].strip()
    else:
        ip = request.client.host if request.client else "unknown"
    return ip or "unknown"


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        if os.getenv("PYTEST_CURRENT_TEST") or request.method == "OPTIONS":
            return await call_next(request)

        path = request.url.path
        if path in EXEMPT_PATHS:
            return await call_next(request)

        client = _client_key(request)
        is_heavy = request.method in ("POST", "PUT", "PATCH") and any(
            path.startswith(prefix) for prefix in AI_AND_EXEC_PREFIXES
        )

        if is_heavy:
            allowed, retry_after = rate_limiter.check(
                f"ai:{client}", max(5, int(settings.AI_RATE_LIMIT_PER_MINUTE))
            )
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={
                        "detail": "Rate limit exceeded for AI/execution requests. Please retry shortly.",
                        "code": "RATE_LIMITED",
                    },
                    headers={"Retry-After": str(retry_after)},
                )

        allowed, retry_after = rate_limiter.check(
            f"gen:{client}", max(20, int(settings.RATE_LIMIT_PER_MINUTE))
        )
        if not allowed:
            return JSONResponse(
                status_code=429,
                content={
                    "detail": "Too many requests. Please pause briefly and try again.",
                    "code": "RATE_LIMITED",
                },
                headers={"Retry-After": str(retry_after)},
            )

        return await call_next(request)
