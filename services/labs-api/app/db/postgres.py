"""Async PostgreSQL JSONB document backend (asyncpg) with row-locked transactions.

Supports Supabase, Neon, RDS, Docker Compose, or local PostgreSQL while remaining
100% API-compatible with all 33 Codyssey document collections.
"""
from __future__ import annotations

import copy
import json
from typing import Any, Callable, Dict, List, Optional

from app.db.codec import decode_value, encode_value, match_filter

COLLECTION_KEY_FIELDS: Dict[str, str] = {
    "users": "id",
    "user_progress": "user_id",
    "leaderboard_entries": "user_id",
    "weekly_leaderboard_snapshots": "week_key",
    "coding_problems": "id",
    "projects": "id",
    "labs": "id",
    "achievements": "id",
    "debug_challenges": "id",
    "debug_profiles": "student_id",
    "debug_knowledge_base": "id",
    "reverse_classroom_sessions": "id",
    "reverse_classroom_kb": "id",
    "reverse_classroom_profiles": "student_id",
    "mentor_conversations": "user_id",
    "mentor_roadmaps": "user_id",
    "learning_attempts": "id",
    "courses": "id",
    "user_files": "id",
}

SCHEMA_DDL = """
CREATE TABLE IF NOT EXISTS codyssey_documents (
    id BIGSERIAL PRIMARY KEY,
    collection TEXT NOT NULL,
    doc_key TEXT,
    payload JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_collection
    ON codyssey_documents (collection);
CREATE UNIQUE INDEX IF NOT EXISTS idx_codyssey_docs_coll_key
    ON codyssey_documents (collection, doc_key)
    WHERE doc_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_payload_gin
    ON codyssey_documents USING GIN (payload);
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_user_id
    ON codyssey_documents (collection, (payload->>'user_id'))
    WHERE payload ? 'user_id';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_email
    ON codyssey_documents (collection, (payload->>'email'))
    WHERE payload ? 'email';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_username
    ON codyssey_documents (collection, (payload->>'username'))
    WHERE payload ? 'username';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_updated_at
    ON codyssey_documents (collection, updated_at DESC);
ALTER TABLE codyssey_documents ENABLE ROW LEVEL SECURITY;
"""


def _extract_doc_key(collection: str, doc: Dict[str, Any]) -> Optional[str]:
    key_field = COLLECTION_KEY_FIELDS.get(collection)
    if key_field and doc.get(key_field) is not None:
        return str(doc[key_field])
    return None


def _apply_mongo_update(doc: Dict[str, Any], update: Dict[str, Any]) -> Dict[str, Any]:
    out = copy.deepcopy(doc)
    if "$set" in update:
        out.update(copy.deepcopy(update["$set"]))
    if "$inc" in update:
        for k, v in update["$inc"].items():
            out[k] = out.get(k, 0) + v
    if "$addToSet" in update:
        for k, v in update["$addToSet"].items():
            arr = out.setdefault(k, [])
            if v not in arr:
                arr.append(v)
    return out


def _decode_row_payload(raw: Any) -> Dict[str, Any]:
    if isinstance(raw, str):
        parsed = json.loads(raw)
    else:
        parsed = raw
    return decode_value(parsed)


class PostgresJSONBCursor:
    def __init__(
        self,
        loader: Callable[[], Any],
        filt: Dict[str, Any],
    ) -> None:
        self._loader = loader
        self._filt = filt
        self._sorts: List[tuple[str, int]] = []
        self._skip = 0
        self._limit: Optional[int] = None

    def sort(self, key_or_list: Any, direction: int = 1) -> "PostgresJSONBCursor":
        if isinstance(key_or_list, list):
            self._sorts.extend(key_or_list)
        else:
            self._sorts.append((key_or_list, direction))
        return self

    def skip(self, n: int) -> "PostgresJSONBCursor":
        self._skip = n
        return self

    def limit(self, n: int) -> "PostgresJSONBCursor":
        self._limit = n
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        docs = await self._loader()
        matched = [d for d in docs if match_filter(d, self._filt)]
        for key, dir_ in reversed(self._sorts):
            matched.sort(
                key=lambda d: (d.get(key) is None, d.get(key)),
                reverse=(dir_ == -1),
            )
        sliced = matched[self._skip :]
        cap = self._limit if self._limit is not None else length
        if cap is not None:
            sliced = sliced[:cap]
        return [copy.deepcopy(d) for d in sliced]


class PostgresJSONBCollection:
    def __init__(self, pool: Any, name: str) -> None:
        self._pool = pool
        self.name = name

    async def create_index(self, *args: Any, **kwargs: Any) -> str:
        return "postgres_gin_index"

    async def _load_all_docs(self) -> List[Dict[str, Any]]:
        async with self._pool.acquire() as conn:
            rows = await conn.fetch(
                "SELECT payload FROM codyssey_documents WHERE collection = $1 ORDER BY id ASC",
                self.name,
            )
        return [_decode_row_payload(r["payload"]) for r in rows]

    async def find_one(self, filt: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        filt = filt or {}
        key_field = COLLECTION_KEY_FIELDS.get(self.name)
        if key_field and len(filt) == 1 and key_field in filt and not isinstance(filt[key_field], dict):
            async with self._pool.acquire() as conn:
                row = await conn.fetchrow(
                    "SELECT payload FROM codyssey_documents WHERE collection = $1 AND doc_key = $2",
                    self.name,
                    str(filt[key_field]),
                )
            return _decode_row_payload(row["payload"]) if row else None

        docs = await self._load_all_docs()
        for doc in docs:
            if match_filter(doc, filt):
                return copy.deepcopy(doc)
        return None

    def find(self, filt: Optional[Dict[str, Any]] = None) -> PostgresJSONBCursor:
        return PostgresJSONBCursor(self._load_all_docs, filt or {})

    async def count_documents(self, filt: Optional[Dict[str, Any]] = None) -> int:
        filt = filt or {}
        if not filt:
            async with self._pool.acquire() as conn:
                val = await conn.fetchval(
                    "SELECT COUNT(*) FROM codyssey_documents WHERE collection = $1",
                    self.name,
                )
            return int(val or 0)
        docs = await self._load_all_docs()
        return sum(1 for d in docs if match_filter(d, filt))

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        stored = copy.deepcopy(doc)
        doc_key = _extract_doc_key(self.name, stored)
        encoded = json.dumps(encode_value(stored))
        async with self._pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at)
                VALUES ($1, $2, $3::jsonb, NOW())
                """,
                self.name,
                doc_key,
                encoded,
            )
        return {"inserted_id": stored.get("_id") or doc_key}

    async def insert_many(self, docs: List[Dict[str, Any]]) -> None:
        if not docs:
            return
        records = [
            (self.name, _extract_doc_key(self.name, d), json.dumps(encode_value(d)))
            for d in docs
        ]
        async with self._pool.acquire() as conn:
            async with conn.transaction():
                await conn.executemany(
                    """
                    INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at)
                    VALUES ($1, $2, $3::jsonb, NOW())
                    """,
                    records,
                )

    async def update_one(
        self, filt: Dict[str, Any], update: Dict[str, Any], upsert: bool = False
    ) -> Dict[str, int]:
        key_field = COLLECTION_KEY_FIELDS.get(self.name)
        direct_key = (
            str(filt[key_field])
            if key_field and len(filt) == 1 and key_field in filt and not isinstance(filt[key_field], dict)
            else None
        )

        async with self._pool.acquire() as conn:
            async with conn.transaction():
                target_row = None
                if direct_key is not None:
                    target_row = await conn.fetchrow(
                        """
                        SELECT id, payload FROM codyssey_documents
                        WHERE collection = $1 AND doc_key = $2
                        FOR UPDATE
                        """,
                        self.name,
                        direct_key,
                    )
                else:
                    rows = await conn.fetch(
                        """
                        SELECT id, payload FROM codyssey_documents
                        WHERE collection = $1
                        ORDER BY id ASC
                        FOR UPDATE
                        """,
                        self.name,
                    )
                    for r in rows:
                        if match_filter(_decode_row_payload(r["payload"]), filt):
                            target_row = r
                            break

                if target_row is not None:
                    current_doc = _decode_row_payload(target_row["payload"])
                    updated_doc = _apply_mongo_update(current_doc, update)
                    doc_key = _extract_doc_key(self.name, updated_doc)
                    await conn.execute(
                        """
                        UPDATE codyssey_documents
                        SET doc_key = $1, payload = $2::jsonb, updated_at = NOW()
                        WHERE id = $3
                        """,
                        doc_key,
                        json.dumps(encode_value(updated_doc)),
                        target_row["id"],
                    )
                    return {"matched_count": 1, "modified_count": 1}

                if upsert:
                    new_doc = _apply_mongo_update(copy.deepcopy(filt), update)
                    doc_key = _extract_doc_key(self.name, new_doc)
                    await conn.execute(
                        """
                        INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at)
                        VALUES ($1, $2, $3::jsonb, NOW())
                        """,
                        self.name,
                        doc_key,
                        json.dumps(encode_value(new_doc)),
                    )
                    return {"matched_count": 0, "modified_count": 1}
        return {"matched_count": 0, "modified_count": 0}

    async def delete_one(self, filt: Dict[str, Any]) -> Dict[str, int]:
        async with self._pool.acquire() as conn:
            async with conn.transaction():
                rows = await conn.fetch(
                    "SELECT id, payload FROM codyssey_documents WHERE collection = $1 ORDER BY id ASC FOR UPDATE",
                    self.name,
                )
                for r in rows:
                    if match_filter(_decode_row_payload(r["payload"]), filt):
                        await conn.execute(
                            "DELETE FROM codyssey_documents WHERE id = $1", r["id"]
                        )
                        return {"deleted_count": 1}
        return {"deleted_count": 0}


class PostgresJSONBDatabase:
    """Async PostgreSQL JSONB database with atomic transactional XP updates."""

    def __init__(self, pool: Any) -> None:
        self._pool = pool
        self._collections: Dict[str, PostgresJSONBCollection] = {}

    @classmethod
    async def create(
        cls,
        dsn: str,
        *,
        min_size: int = 1,
        max_size: int = 10,
        ssl_mode: str = "auto",
    ) -> "PostgresJSONBDatabase":
        import asyncpg  # type: ignore[import-not-found]
        from urllib.parse import urlparse

        parsed = urlparse(dsn)
        host = (parsed.hostname or "").lower()
        is_local = host in ("", "localhost", "127.0.0.1", "postgres", "db")
        mode = (ssl_mode or "auto").lower().strip()
        ssl_arg: Any = None
        if mode == "require" or (mode == "auto" and not is_local) or "sslmode=require" in dsn.lower():
            ssl_arg = "require"
        elif mode == "disable":
            ssl_arg = False

        # statement_cache_size=0 is mandatory for Supabase Supavisor Transaction Pooler (port 6543)
        pool = await asyncpg.create_pool(
            dsn=dsn,
            min_size=min_size,
            max_size=max_size,
            command_timeout=20.0,
            timeout=15.0,
            statement_cache_size=0,
            ssl=ssl_arg,
        )
        instance = cls(pool)
        await instance.init_schema()
        return instance

    async def init_schema(self) -> None:
        async with self._pool.acquire() as conn:
            await conn.execute(SCHEMA_DDL)

    def __getitem__(self, name: str) -> PostgresJSONBCollection:
        if name not in self._collections:
            self._collections[name] = PostgresJSONBCollection(self._pool, name)
        return self._collections[name]

    async def atomic_award_xp(
        self,
        *,
        user_id: str,
        username: str,
        full_name: str,
        avatar_initials: str,
        streak_days: int,
        xp_delta: int,
        now: Any,
        level_step: int = 250,
        add_solved_problem: Optional[str] = None,
        add_completed_lab: Optional[str] = None,
        add_completed_project: Optional[str] = None,
        extra_progress_set: Optional[Dict[str, Any]] = None,
        xp_event_reason: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Atomically credit XP across users, user_progress, and leaderboard_entries."""
        async with self._pool.acquire() as conn:
            async with conn.transaction():
                user_row = await conn.fetchrow(
                    """
                    SELECT id, payload FROM codyssey_documents
                    WHERE collection = 'users' AND doc_key = $1
                    FOR UPDATE
                    """,
                    user_id,
                )
                prog_row = await conn.fetchrow(
                    """
                    SELECT id, payload FROM codyssey_documents
                    WHERE collection = 'user_progress' AND doc_key = $1
                    FOR UPDATE
                    """,
                    user_id,
                )
                lb_row = await conn.fetchrow(
                    """
                    SELECT id, payload FROM codyssey_documents
                    WHERE collection = 'leaderboard_entries' AND doc_key = $1
                    FOR UPDATE
                    """,
                    user_id,
                )

                user_doc = _decode_row_payload(user_row["payload"]) if user_row else {"id": user_id, "xp": 0, "level": 1}
                prog_doc = (
                    _decode_row_payload(prog_row["payload"])
                    if prog_row
                    else {
                        "user_id": user_id,
                        "solved_problem_ids": [],
                        "attempted_problem_ids": [],
                        "completed_lab_ids": [],
                        "completed_project_ids": [],
                        "xp": user_doc.get("xp", 0),
                        "level": user_doc.get("level", 1),
                        "streak_days": streak_days,
                    }
                )

                # Idempotency checks inside the row-locked transaction
                already_done = False
                if add_solved_problem and add_solved_problem in prog_doc.get("solved_problem_ids", []):
                    already_done = True
                if add_completed_lab and add_completed_lab in prog_doc.get("completed_lab_ids", []):
                    already_done = True
                if add_completed_project and add_completed_project in prog_doc.get("completed_project_ids", []):
                    already_done = True

                credited = 0 if (already_done or xp_delta <= 0) else int(xp_delta)
                base_xp = max(int(user_doc.get("xp", 0)), int(prog_doc.get("xp", 0)))
                new_xp = base_xp + credited
                new_level = max(1, (new_xp // level_step) + 1)

                if add_solved_problem and add_solved_problem not in prog_doc.setdefault("solved_problem_ids", []):
                    prog_doc["solved_problem_ids"].append(add_solved_problem)
                if add_completed_lab and add_completed_lab not in prog_doc.setdefault("completed_lab_ids", []):
                    prog_doc["completed_lab_ids"].append(add_completed_lab)
                if add_completed_project and add_completed_project not in prog_doc.setdefault("completed_project_ids", []):
                    prog_doc["completed_project_ids"].append(add_completed_project)
                if extra_progress_set:
                    prog_doc.update(copy.deepcopy(extra_progress_set))
                prog_doc["xp"] = new_xp
                prog_doc["level"] = new_level
                prog_doc["updated_at"] = now

                if prog_row:
                    await conn.execute(
                        "UPDATE codyssey_documents SET payload = $1::jsonb, updated_at = NOW() WHERE id = $2",
                        json.dumps(encode_value(prog_doc)),
                        prog_row["id"],
                    )
                else:
                    await conn.execute(
                        "INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at) VALUES ('user_progress', $1, $2::jsonb, NOW())",
                        user_id,
                        json.dumps(encode_value(prog_doc)),
                    )

                if user_row and credited > 0:
                    user_doc["xp"] = new_xp
                    user_doc["level"] = new_level
                    await conn.execute(
                        "UPDATE codyssey_documents SET payload = $1::jsonb, updated_at = NOW() WHERE id = $2",
                        json.dumps(encode_value(user_doc)),
                        user_row["id"],
                    )

                lb_doc = (
                    _decode_row_payload(lb_row["payload"])
                    if lb_row
                    else {
                        "user_id": user_id,
                        "username": username,
                        "full_name": full_name,
                        "avatar_initials": avatar_initials,
                        "problems_solved": 0,
                        "streak_days": streak_days,
                    }
                )
                lb_doc["xp"] = new_xp
                lb_doc["level"] = new_level
                lb_doc["problems_solved"] = max(
                    int(lb_doc.get("problems_solved", 0)),
                    len(prog_doc.get("solved_problem_ids", [])),
                )
                iso_year, iso_week, _ = now.isocalendar()
                week_key = f"{iso_year}-W{iso_week:02d}"
                prev_week_xp = (
                    int(lb_doc.get("weekly_xp", 0))
                    if lb_doc.get("weekly_period_key") == week_key
                    else 0
                )
                prev_week_solved = (
                    int(lb_doc.get("weekly_problems_solved", 0))
                    if lb_doc.get("weekly_period_key") == week_key
                    else 0
                )
                lb_doc["weekly_period_key"] = week_key
                lb_doc["weekly_xp"] = prev_week_xp + credited
                lb_doc["weekly_problems_solved"] = prev_week_solved + (
                    1 if (add_solved_problem and not already_done) else 0
                )
                if lb_row:
                    await conn.execute(
                        "UPDATE codyssey_documents SET payload = $1::jsonb, updated_at = NOW() WHERE id = $2",
                        json.dumps(encode_value(lb_doc)),
                        lb_row["id"],
                    )
                else:
                    await conn.execute(
                        "INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at) VALUES ('leaderboard_entries', $1, $2::jsonb, NOW())",
                        user_id,
                        json.dumps(encode_value(lb_doc)),
                    )

                if xp_event_reason and credited > 0:
                    ev_doc = {
                        "user_id": user_id,
                        "amount": credited,
                        "reason": xp_event_reason,
                        "at": now,
                    }
                    await conn.execute(
                        "INSERT INTO codyssey_documents (collection, doc_key, payload, updated_at) VALUES ('devlab_xp_events', NULL, $1::jsonb, NOW())",
                        json.dumps(encode_value(ev_doc)),
                    )

                return {
                    "xp_awarded": credited,
                    "xp": new_xp,
                    "level": new_level,
                    "completed_lab_count": len(prog_doc.get("completed_lab_ids", [])),
                    "problems_solved": len(prog_doc.get("solved_problem_ids", [])),
                }

    async def close(self) -> None:
        await self._pool.close()
