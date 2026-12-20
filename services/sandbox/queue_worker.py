"""Bounded async execution job queue with SSE verdict streaming & optional Redis mirror."""
from __future__ import annotations

import asyncio
import json
import os
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, AsyncIterator, Callable, Dict, List, Optional


@dataclass
class JobRecord:
    job_id: str
    status: str = "queued"  # queued | running | completed | failed
    created_at: float = field(default_factory=time.time)
    started_at: Optional[float] = None
    finished_at: Optional[float] = None
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    subscribers: List[asyncio.Queue[Optional[Dict[str, Any]]]] = field(default_factory=list)

    def to_public(self) -> Dict[str, Any]:
        return {
            "job_id": self.job_id,
            "status": self.status,
            "created_at": self.created_at,
            "started_at": self.started_at,
            "finished_at": self.finished_at,
            "result": self.result,
            "error": self.error,
        }


class AsyncExecutionQueue:
    """Non-blocking bounded worker pool for code execution with SSE status streaming.

    Runs zero-config in-process (`memory`) locally, and optionally mirrors job state
    to Redis (`SANDBOX_QUEUE_BACKEND=redis` + `REDIS_URL`) when deployed with Redis.
    """

    def __init__(
        self,
        executor: Callable[[Any], Dict[str, Any]],
        *,
        max_workers: int = 4,
        max_queue: int = 64,
        retention_seconds: float = 600.0,
    ) -> None:
        self._executor = executor
        self._max_workers = max(1, max_workers)
        self._max_queue = max(1, max_queue)
        self._retention_seconds = retention_seconds
        self._queue: Optional[asyncio.Queue[tuple[str, Any]]] = None
        self._workers: List[asyncio.Task[None]] = []
        self._jobs: Dict[str, JobRecord] = {}
        self._redis: Any = None
        self.active_backend: str = "memory"

    async def start(self) -> None:
        if self._workers:
            return
        self._queue = asyncio.Queue(maxsize=self._max_queue)

        desired_backend = os.environ.get("SANDBOX_QUEUE_BACKEND", "memory").lower().strip()
        redis_url = os.environ.get("REDIS_URL", "").strip()
        if desired_backend == "redis" and redis_url:
            try:
                import redis.asyncio as aioredis  # type: ignore[import-not-found]

                client = aioredis.from_url(redis_url, decode_responses=True)
                await client.ping()
                self._redis = client
                self.active_backend = "redis"
            except Exception:
                self._redis = None
                self.active_backend = "memory"
        else:
            self.active_backend = "memory"

        for idx in range(self._max_workers):
            task = asyncio.create_task(self._worker_loop(), name=f"sandbox-worker-{idx}")
            self._workers.append(task)

    async def stop(self) -> None:
        for task in self._workers:
            task.cancel()
        if self._workers:
            await asyncio.gather(*self._workers, return_exceptions=True)
        self._workers.clear()
        if self._redis is not None:
            try:
                await self._redis.aclose()
            except Exception:
                pass
            self._redis = None

    def _evict_expired(self) -> None:
        cutoff = time.time() - self._retention_seconds
        stale = [
            jid
            for jid, rec in self._jobs.items()
            if rec.finished_at is not None and rec.finished_at < cutoff
        ]
        for jid in stale:
            self._jobs.pop(jid, None)
        if len(self._jobs) > 500:
            completed = sorted(
                (r for r in self._jobs.values() if r.finished_at is not None),
                key=lambda r: r.finished_at or 0.0,
            )
            for rec in completed[: len(self._jobs) - 500]:
                self._jobs.pop(rec.job_id, None)

    async def _mirror_redis(self, rec: JobRecord) -> None:
        if self._redis is None:
            return
        try:
            payload = json.dumps(rec.to_public())
            await self._redis.setex(
                f"codyssey:sandbox:job:{rec.job_id}",
                int(self._retention_seconds),
                payload,
            )
            await self._redis.publish(f"codyssey:sandbox:events:{rec.job_id}", payload)
        except Exception:
            pass

    def _notify(self, rec: JobRecord, event_name: str, terminal: bool = False) -> None:
        payload = {"event": event_name, "data": rec.to_public()}
        for q in list(rec.subscribers):
            try:
                q.put_nowait(payload)
                if terminal:
                    q.put_nowait(None)
            except asyncio.QueueFull:
                pass

    async def submit(self, payload: Any) -> JobRecord:
        if self._queue is None or not self._workers:
            await self.start()
        assert self._queue is not None
        self._evict_expired()
        job_id = f"job_{uuid.uuid4().hex[:14]}"
        rec = JobRecord(job_id=job_id, status="queued")
        self._jobs[job_id] = rec
        try:
            self._queue.put_nowait((job_id, payload))
        except asyncio.QueueFull:
            self._jobs.pop(job_id, None)
            raise
        await self._mirror_redis(rec)
        return rec

    def get(self, job_id: str) -> Optional[JobRecord]:
        return self._jobs.get(job_id)

    @property
    def queued_count(self) -> int:
        return self._queue.qsize() if self._queue is not None else 0

    @property
    def active_workers(self) -> int:
        return sum(1 for r in self._jobs.values() if r.status == "running")

    async def _worker_loop(self) -> None:
        assert self._queue is not None
        while True:
            job_id, payload = await self._queue.get()
            rec = self._jobs.get(job_id)
            if rec is None:
                self._queue.task_done()
                continue
            rec.status = "running"
            rec.started_at = time.time()
            self._notify(rec, "status")
            await self._mirror_redis(rec)
            try:
                result = await asyncio.to_thread(self._executor, payload)
                rec.result = result
                rec.status = "completed"
                rec.finished_at = time.time()
                self._notify(rec, "done", terminal=True)
            except Exception as exc:
                rec.error = str(exc)
                rec.status = "failed"
                rec.finished_at = time.time()
                self._notify(rec, "error", terminal=True)
            finally:
                await self._mirror_redis(rec)
                self._queue.task_done()

    async def stream_events(self, job_id: str) -> AsyncIterator[str]:
        rec = self._jobs.get(job_id)
        if rec is None:
            yield f"event: error\ndata: {json.dumps({'detail': 'Job not found'})}\n\n"
            return

        if rec.status in ("completed", "failed"):
            ev = "done" if rec.status == "completed" else "error"
            yield f"event: {ev}\ndata: {json.dumps(rec.to_public())}\n\n"
            return

        sub_queue: asyncio.Queue[Optional[Dict[str, Any]]] = asyncio.Queue(maxsize=32)
        rec.subscribers.append(sub_queue)
        try:
            yield f"event: status\ndata: {json.dumps(rec.to_public())}\n\n"
            while True:
                item = await asyncio.wait_for(sub_queue.get(), timeout=60.0)
                if item is None:
                    break
                yield f"event: {item['event']}\ndata: {json.dumps(item['data'])}\n\n"
        except asyncio.TimeoutError:
            yield f"event: error\ndata: {json.dumps({'job_id': job_id, 'detail': 'Stream timed out'})}\n\n"
        finally:
            if sub_queue in rec.subscribers:
                rec.subscribers.remove(sub_queue)
