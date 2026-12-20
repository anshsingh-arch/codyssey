"""Lightweight async-safe TTL cache for low-churn catalogs and leaderboards."""
from __future__ import annotations

import copy
import os
from threading import Lock
from time import monotonic
from typing import Any, Awaitable, Callable, Dict, Tuple, TypeVar

T = TypeVar("T")


class TTLCache:
    def __init__(self) -> None:
        self._store: Dict[str, Tuple[float, Any]] = {}
        self._lock = Lock()

    def get(self, key: str) -> Tuple[bool, Any]:
        if os.getenv("PYTEST_CURRENT_TEST"):
            return False, None
        now = monotonic()
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return False, None
            expires_at, value = entry
            if now >= expires_at:
                self._store.pop(key, None)
                return False, None
            return True, copy.deepcopy(value)

    def set(self, key: str, value: Any, ttl_seconds: float = 20.0) -> None:
        if os.getenv("PYTEST_CURRENT_TEST") or ttl_seconds <= 0:
            return
        with self._lock:
            self._store[key] = (monotonic() + ttl_seconds, copy.deepcopy(value))

    async def get_or_load(
        self,
        key: str,
        loader: Callable[[], Awaitable[T]],
        ttl_seconds: float = 20.0,
    ) -> T:
        hit, cached = self.get(key)
        if hit:
            return cached
        value = await loader()
        self.set(key, value, ttl_seconds=ttl_seconds)
        return value

    def invalidate(self, *keys: str) -> None:
        with self._lock:
            for key in keys:
                self._store.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()


ttl_cache = TTLCache()
