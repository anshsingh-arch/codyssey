"""Lifespan-managed shared httpx.AsyncClient connection pool."""
from __future__ import annotations

from typing import Optional
import httpx


class AsyncHTTPPool:
    """Single shared async HTTP client pool initialized in FastAPI lifespan."""

    def __init__(self) -> None:
        self._client: Optional[httpx.AsyncClient] = None

    def _build_client(self) -> httpx.AsyncClient:
        limits = httpx.Limits(
            max_connections=100,
            max_keepalive_connections=20,
            keepalive_expiry=30.0,
        )
        return httpx.AsyncClient(
            limits=limits,
            timeout=httpx.Timeout(30.0, connect=5.0),
            follow_redirects=False,
        )

    def startup(self) -> None:
        if self._client is None or self._client.is_closed:
            self._client = self._build_client()

    async def shutdown(self) -> None:
        if self._client is not None and not self._client.is_closed:
            await self._client.aclose()
        self._client = None

    def get_client(self) -> httpx.AsyncClient:
        """Return the pooled client (lazily creating one if accessed outside lifespan)."""
        if self._client is None or self._client.is_closed:
            self._client = self._build_client()
        return self._client

    @property
    def is_active(self) -> bool:
        return self._client is not None and not self._client.is_closed


http_pool = AsyncHTTPPool()
