"""Stage C tests: PostgreSQL JSONB adapter, row-locked atomic XP, and DB fallback."""
from __future__ import annotations

import asyncio
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
import sys
from pathlib import Path
from typing import Any, Dict, List, Optional

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.core.config import settings
from app.db.database import DatabaseManager, PersistentSQLiteDatabase
from app.db.postgres import PostgresJSONBDatabase, SCHEMA_DDL
from app.services.xp_service import award_user_xp


class _MockAsyncpgConn:
    """In-process asyncpg connection simulator enforcing transaction + FOR UPDATE lock."""

    def __init__(self, state: Dict[str, Any]) -> None:
        self._state = state

    @asynccontextmanager
    async def transaction(self):
        async with self._state["tx_lock"]:
            self._state["tx_count"] += 1
            yield

    async def execute(self, query: str, *args: Any) -> str:
        q = " ".join(query.split())
        if "CREATE TABLE IF NOT EXISTS codyssey_documents" in q:
            self._state["ddl_executed"] = True
            return "OK"
        if q.startswith("INSERT INTO codyssey_documents"):
            if "VALUES ('user_progress'" in q:
                coll, doc_key, payload = "user_progress", args[0], args[1]
            elif "VALUES ('leaderboard_entries'" in q:
                coll, doc_key, payload = "leaderboard_entries", args[0], args[1]
            elif "VALUES ('devlab_xp_events'" in q:
                coll, doc_key, payload = "devlab_xp_events", None, args[0]
            else:
                coll, doc_key, payload = args[0], args[1], args[2]
            self._state["seq"] += 1
            self._state["rows"].append(
                {
                    "id": self._state["seq"],
                    "collection": coll,
                    "doc_key": doc_key,
                    "payload": payload,
                }
            )
            return "INSERT 1"
        if q.startswith("UPDATE codyssey_documents SET doc_key"):
            doc_key, payload, row_id = args[0], args[1], args[2]
            for r in self._state["rows"]:
                if r["id"] == row_id:
                    r["doc_key"] = doc_key
                    r["payload"] = payload
            return "UPDATE 1"
        if q.startswith("UPDATE codyssey_documents SET payload"):
            payload, row_id = args[0], args[1]
            for r in self._state["rows"]:
                if r["id"] == row_id:
                    r["payload"] = payload
            return "UPDATE 1"
        if q.startswith("DELETE FROM codyssey_documents WHERE id = $1"):
            row_id = args[0]
            self._state["rows"] = [r for r in self._state["rows"] if r["id"] != row_id]
            return "DELETE 1"
        raise AssertionError(f"Unexpected SQL: {q}")

    async def executemany(self, query: str, records: List[tuple[Any, ...]]) -> None:
        for rec in records:
            await self.execute(query, *rec)

    async def fetch(self, query: str, *args: Any) -> List[Dict[str, Any]]:
        q = " ".join(query.split())
        if "FOR UPDATE" in q:
            self._state["for_update_calls"] += 1
        coll = args[0]
        return [
            {"id": r["id"], "payload": r["payload"]}
            for r in self._state["rows"]
            if r["collection"] == coll
        ]

    async def fetchrow(self, query: str, *args: Any) -> Optional[Dict[str, Any]]:
        q = " ".join(query.split())
        if "FOR UPDATE" in q:
            self._state["for_update_calls"] += 1
        if "collection = 'users'" in q:
            coll, key = "users", args[0]
        elif "collection = 'user_progress'" in q:
            coll, key = "user_progress", args[0]
        elif "collection = 'leaderboard_entries'" in q:
            coll, key = "leaderboard_entries", args[0]
        else:
            coll, key = args[0], args[1]
        for r in self._state["rows"]:
            if r["collection"] == coll and r["doc_key"] == key:
                return {"id": r["id"], "payload": r["payload"]}
        return None

    async def fetchval(self, query: str, *args: Any) -> int:
        coll = args[0]
        return sum(1 for r in self._state["rows"] if r["collection"] == coll)


class _MockAsyncpgPool:
    def __init__(self) -> None:
        self.state: Dict[str, Any] = {
            "seq": 0,
            "rows": [],
            "ddl_executed": False,
            "tx_count": 0,
            "for_update_calls": 0,
            "tx_lock": asyncio.Lock(),
        }
        self.closed = False

    @asynccontextmanager
    async def acquire(self):
        yield _MockAsyncpgConn(self.state)

    async def close(self) -> None:
        self.closed = True


@pytest.mark.asyncio
async def test_concurrent_atomic_xp_sqlite_no_lost_updates(tmp_path):
    db = PersistentSQLiteDatabase(tmp_path / "xp_atomic.sqlite3")
    try:
        user = {
            "id": "usr_race_01",
            "username": "race_tester",
            "full_name": "Race Tester",
            "avatar_initials": "RT",
            "xp": 0,
            "level": 1,
            "streak_days": 3,
        }
        await db["users"].insert_one(dict(user))
        await db["user_progress"].insert_one(
            {
                "user_id": user["id"],
                "solved_problem_ids": [],
                "completed_lab_ids": [],
                "completed_project_ids": [],
                "xp": 0,
                "level": 1,
            }
        )
        await db["leaderboard_entries"].insert_one(
            {
                "user_id": user["id"],
                "username": user["username"],
                "full_name": user["full_name"],
                "avatar_initials": "RT",
                "xp": 0,
                "level": 1,
                "problems_solved": 0,
                "streak_days": 3,
            }
        )

        # 20 concurrent +25 XP grants must sum to exactly 500 XP
        await asyncio.gather(
            *(award_user_xp(db, user, 25, xp_event_reason=f"ev_{i}") for i in range(20))
        )

        # 10 concurrent idempotent lab completions must add +100 XP strictly once
        results = await asyncio.gather(
            *(
                award_user_xp(db, user, 100, add_completed_lab="temple:python-lists")
                for _ in range(10)
            )
        )
        assert sum(r["xp_awarded"] for r in results) == 100

        u_doc = await db["users"].find_one({"id": user["id"]})
        p_doc = await db["user_progress"].find_one({"user_id": user["id"]})
        lb_doc = await db["leaderboard_entries"].find_one({"user_id": user["id"]})
        assert u_doc is not None and u_doc["xp"] == 600
        assert p_doc is not None and p_doc["xp"] == 600
        assert lb_doc is not None and lb_doc["xp"] == 600
        assert p_doc["completed_lab_ids"] == ["temple:python-lists"]
        assert u_doc["level"] == 3
    finally:
        db.close()


@pytest.mark.asyncio
async def test_postgres_jsonb_adapter_crud_and_atomic_xp():
    pool = _MockAsyncpgPool()
    pg_db = PostgresJSONBDatabase(pool)
    await pg_db.init_schema()
    assert pool.state["ddl_executed"] is True
    assert "GIN (payload)" in SCHEMA_DDL

    created = datetime(2026, 12, 20, 12, 30, 0, tzinfo=timezone.utc)
    user = {
        "id": "usr_pg_01",
        "username": "pg_student",
        "full_name": "PG Student",
        "avatar_initials": "PS",
        "xp": 100,
        "level": 1,
        "streak_days": 4,
        "created_at": created,
    }
    await pg_db["users"].insert_one(user)
    loaded = await pg_db["users"].find_one({"id": "usr_pg_01"})
    assert loaded is not None
    assert loaded["created_at"] == created

    # Update with $set, $inc, $addToSet via FOR UPDATE
    await pg_db["user_progress"].update_one(
        {"user_id": "usr_pg_01"},
        {"$set": {"xp": 100, "level": 1}, "$addToSet": {"solved_problem_ids": "prob_1"}},
        upsert=True,
    )
    prog = await pg_db["user_progress"].find_one({"user_id": "usr_pg_01"})
    assert prog is not None and prog["solved_problem_ids"] == ["prob_1"]

    # Concurrent atomic XP awards through Postgres row-locked transaction
    await asyncio.gather(
        *(award_user_xp(pg_db, user, 50, xp_event_reason=f"pg_{i}") for i in range(6))
    )
    res_dup = await asyncio.gather(
        *(
            award_user_xp(pg_db, user, 150, add_completed_project="proj_1")
            for _ in range(5)
        )
    )
    assert sum(r["xp_awarded"] for r in res_dup) == 150

    final_user = await pg_db["users"].find_one({"id": "usr_pg_01"})
    final_lb = await pg_db["leaderboard_entries"].find_one({"user_id": "usr_pg_01"})
    assert final_user is not None and final_user["xp"] == 550  # 100 + 6*50 + 150
    assert final_lb is not None and final_lb["xp"] == 550
    assert pool.state["for_update_calls"] > 0
    assert pool.state["tx_count"] >= 11

    # Sort, limit, count, and delete
    await pg_db["leaderboard_entries"].insert_one({"user_id": "usr_pg_02", "xp": 900})
    top = await pg_db["leaderboard_entries"].find({}).sort("xp", -1).limit(1).to_list(1)
    assert top[0]["user_id"] == "usr_pg_02"
    assert await pg_db["leaderboard_entries"].count_documents({}) == 2
    deleted = await pg_db["leaderboard_entries"].delete_one({"user_id": "usr_pg_02"})
    assert deleted["deleted_count"] == 1

    await pg_db.close()
    assert pool.closed is True


@pytest.mark.asyncio
async def test_database_manager_postgres_fallback_to_sqlite(tmp_path, monkeypatch):
    monkeypatch.delenv("PYTEST_CURRENT_TEST", raising=False)
    monkeypatch.setattr(settings, "USE_IN_MEMORY_DB", False)
    monkeypatch.setattr(settings, "DATABASE_MODE", "postgres")
    monkeypatch.setattr(settings, "POSTGRES_DSN", "postgresql://bad:bad@127.0.0.1:1/none")
    monkeypatch.setattr(settings, "SQLITE_DB_PATH", str(tmp_path / "fallback.sqlite3"))
    monkeypatch.setattr(settings, "STRICT_DATABASE_MODE", False)

    mgr = DatabaseManager()
    await mgr.connect()
    try:
        assert mgr.active_mode == "sqlite"
        assert isinstance(mgr.db, PersistentSQLiteDatabase)
    finally:
        await mgr.disconnect()

    # Strict mode must raise instead of silently falling back
    monkeypatch.setattr(settings, "STRICT_DATABASE_MODE", True)
    mgr_strict = DatabaseManager()
    with pytest.raises(Exception):
        await mgr_strict.connect()
