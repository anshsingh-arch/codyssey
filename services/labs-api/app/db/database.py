from __future__ import annotations
import copy
import json
import os
from pathlib import Path
import sqlite3
from threading import Lock
from typing import Any, Dict, List, Optional
from app.core.config import settings
from app.db.codec import decode_value as _decode_value
from app.db.codec import encode_value as _encode_value
from app.db.codec import match_filter as _match_filter
from app.db.postgres import PostgresJSONBDatabase


COLLECTIONS = [
    "users",
    "labs",
    "lab_modules",
    "coding_problems",
    "test_cases",
    "projects",
    "project_tasks",
    "submissions",
    "execution_sessions",
    "user_progress",
    "achievements",
    "user_achievements",
    "bookmarks",
    "leaderboard_entries",
    "weekly_leaderboard_snapshots",
    "devlab_workspaces",
    "devlab_items",
    "devlab_attempts",
    "devlab_xp_events",
    "devlab_achievements",
    "debug_challenges",
    "debug_submissions",
    "debug_profiles",
    "debug_workspaces",
    "debug_knowledge_base",
    "debug_api_logs",
    "debug_hint_events",
    "reverse_classroom_sessions",
    "reverse_classroom_kb",
    "reverse_classroom_profiles",
    "mentor_conversations",
    "mentor_roadmaps",
    "learning_checks",
    "learning_attempts",
    "courses",
    "user_files",
]


class InMemoryCursor:
    def __init__(self, docs: List[Dict[str, Any]]):
        self._docs = docs
        self._skip = 0
        self._limit: Optional[int] = None

    def sort(self, key_or_list: Any, direction: int = 1) -> "InMemoryCursor":
        if isinstance(key_or_list, list):
            for key, dir_ in reversed(key_or_list):
                self._docs.sort(key=lambda d: (d.get(key) is None, d.get(key)), reverse=(dir_ == -1))
        else:
            self._docs.sort(
                key=lambda d: (d.get(key_or_list) is None, d.get(key_or_list)),
                reverse=(direction == -1),
            )
        return self

    def skip(self, n: int) -> "InMemoryCursor":
        self._skip = n
        return self

    def limit(self, n: int) -> "InMemoryCursor":
        self._limit = n
        return self

    async def to_list(self, length: Optional[int] = None) -> List[Dict[str, Any]]:
        sliced = self._docs[self._skip :]
        cap = self._limit if self._limit is not None else length
        if cap is not None:
            sliced = sliced[:cap]
        return [copy.deepcopy(d) for d in sliced]


class InMemoryCollection:
    def __init__(self, name: str, on_write: Any = None):
        self.name = name
        self._docs: List[Dict[str, Any]] = []
        self._on_write = on_write

    def _persist(self) -> None:
        if self._on_write is not None:
            self._on_write(self.name, self._docs)

    async def create_index(self, *args: Any, **kwargs: Any) -> str:
        return "local_index"

    async def find_one(self, filt: Optional[Dict[str, Any]] = None) -> Optional[Dict[str, Any]]:
        filt = filt or {}
        for d in self._docs:
            if _match_filter(d, filt):
                return copy.deepcopy(d)
        return None

    def find(self, filt: Optional[Dict[str, Any]] = None) -> InMemoryCursor:
        filt = filt or {}
        matched = [copy.deepcopy(d) for d in self._docs if _match_filter(d, filt)]
        return InMemoryCursor(matched)

    async def count_documents(self, filt: Optional[Dict[str, Any]] = None) -> int:
        filt = filt or {}
        return sum(1 for d in self._docs if _match_filter(d, filt))

    async def insert_one(self, doc: Dict[str, Any]) -> Dict[str, Any]:
        stored = copy.deepcopy(doc)
        self._docs.append(stored)
        self._persist()
        return {"inserted_id": stored.get("_id")}

    async def insert_many(self, docs: List[Dict[str, Any]]) -> None:
        for d in docs:
            self._docs.append(copy.deepcopy(d))
        self._persist()

    async def update_one(
        self, filt: Dict[str, Any], update: Dict[str, Any], upsert: bool = False
    ) -> Dict[str, int]:
        for idx, d in enumerate(self._docs):
            if _match_filter(d, filt):
                if "$set" in update:
                    d.update(copy.deepcopy(update["$set"]))
                if "$inc" in update:
                    for k, v in update["$inc"].items():
                        d[k] = d.get(k, 0) + v
                if "$addToSet" in update:
                    for k, v in update["$addToSet"].items():
                        arr = d.setdefault(k, [])
                        if v not in arr:
                            arr.append(v)
                self._docs[idx] = d
                self._persist()
                return {"matched_count": 1, "modified_count": 1}
        if upsert:
            new_doc = copy.deepcopy(filt)
            if "$set" in update:
                new_doc.update(copy.deepcopy(update["$set"]))
            if "$inc" in update:
                for k, v in update["$inc"].items():
                    new_doc[k] = new_doc.get(k, 0) + v
            if "$addToSet" in update:
                for k, v in update["$addToSet"].items():
                    arr = new_doc.setdefault(k, [])
                    if v not in arr:
                        arr.append(v)
            self._docs.append(new_doc)
            self._persist()
            return {"matched_count": 0, "modified_count": 1}
        return {"matched_count": 0, "modified_count": 0}

    async def delete_one(self, filt: Dict[str, Any]) -> Dict[str, int]:
        for idx, d in enumerate(self._docs):
            if _match_filter(d, filt):
                self._docs.pop(idx)
                self._persist()
                return {"deleted_count": 1}
        return {"deleted_count": 0}


class InMemoryDatabase:
    def __init__(self):
        self._collections: Dict[str, InMemoryCollection] = {
            name: InMemoryCollection(name) for name in COLLECTIONS
        }

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name)
        return self._collections[name]


class PersistentSQLiteDatabase:
    """Drop-in async document store backed by a local SQLite database file."""

    def __init__(self, db_path: Path):
        self.db_path = db_path
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = Lock()
        self._conn = sqlite3.connect(str(self.db_path), check_same_thread=False, timeout=10)
        self._conn.execute("PRAGMA journal_mode=WAL;")
        self._conn.execute(
            """
            CREATE TABLE IF NOT EXISTS collections (
                name TEXT PRIMARY KEY,
                payload TEXT NOT NULL
            )
            """
        )
        self._conn.commit()
        self._collections: Dict[str, InMemoryCollection] = {}
        self._load_all()

    def _load_all(self) -> None:
        rows = self._conn.execute("SELECT name, payload FROM collections").fetchall()
        loaded: Dict[str, List[Dict[str, Any]]] = {}
        for name, payload in rows:
            try:
                loaded[name] = _decode_value(json.loads(payload))
            except json.JSONDecodeError:
                loaded[name] = []

        for name in set(COLLECTIONS) | set(loaded.keys()):
            coll = InMemoryCollection(name, on_write=self._save_collection)
            coll._docs = loaded.get(name, [])
            self._collections[name] = coll

    def _save_collection(self, name: str, docs: List[Dict[str, Any]]) -> None:
        encoded = json.dumps(_encode_value(docs), separators=(",", ":"))
        with self._lock:
            self._conn.execute(
                "INSERT OR REPLACE INTO collections (name, payload) VALUES (?, ?)",
                (name, encoded),
            )
            self._conn.commit()

    def __getitem__(self, name: str) -> InMemoryCollection:
        if name not in self._collections:
            self._collections[name] = InMemoryCollection(name, on_write=self._save_collection)
        return self._collections[name]

    def close(self) -> None:
        with self._lock:
            self._conn.close()


class DatabaseManager:
    client: Any = None
    db: Any = None
    active_mode: str = "sqlite"

    def _resolve_sqlite_path(self) -> Path:
        raw = Path(settings.SQLITE_DB_PATH)
        if raw.is_absolute():
            return raw
        service_root = Path(__file__).resolve().parents[2]
        return service_root / raw

    async def connect(self) -> None:
        mode = settings.DATABASE_MODE.lower().strip()
        if settings.USE_IN_MEMORY_DB or mode == "memory" or os.getenv("PYTEST_CURRENT_TEST"):
            self.db = InMemoryDatabase()
            self.active_mode = "in_memory"
            return

        if mode == "postgres" and settings.POSTGRES_DSN.strip():
            try:
                self.db = await PostgresJSONBDatabase.create(
                    settings.POSTGRES_DSN.strip(),
                    min_size=settings.PG_POOL_MIN_SIZE,
                    max_size=settings.PG_POOL_MAX_SIZE,
                    ssl_mode=settings.PG_SSL_MODE,
                )
                self.active_mode = "postgres"
                return
            except Exception:
                if settings.STRICT_DATABASE_MODE:
                    raise

        if mode == "mongodb":
            try:
                from motor.motor_asyncio import AsyncIOMotorClient

                client = AsyncIOMotorClient(settings.MONGODB_URI, serverSelectionTimeoutMS=2500)
                await client.admin.command("ping")
                self.client = client
                self.db = self.client[settings.MONGODB_DB_NAME]
                self.active_mode = "mongodb"
                await self.ensure_indexes()
                return
            except Exception:
                if settings.STRICT_DATABASE_MODE:
                    raise

        self.db = PersistentSQLiteDatabase(self._resolve_sqlite_path())
        self.active_mode = "sqlite"

    async def disconnect(self) -> None:
        if self.client is not None:
            self.client.close()
            self.client = None
        if isinstance(self.db, PostgresJSONBDatabase):
            await self.db.close()
            self.db = None
        elif isinstance(self.db, PersistentSQLiteDatabase):
            self.db.close()
            self.db = None

    async def ensure_indexes(self) -> None:
        if self.db is None:
            return
        from pymongo.errors import PyMongoError

        index_specs = [
            ("users", "email", {"unique": True, "sparse": True}),
            ("users", "username", {"unique": True, "sparse": True}),
            ("coding_problems", "slug", {"unique": True}),
            ("coding_problems", [("difficulty", 1), ("topics", 1)], {}),
            ("test_cases", "problem_id", {}),
            ("submissions", [("user_id", 1), ("problem_id", 1), ("created_at", -1)], {}),
            ("bookmarks", [("user_id", 1), ("problem_id", 1)], {"unique": True}),
            ("user_progress", "user_id", {"unique": True}),
            ("leaderboard_entries", [("xp", -1)], {}),
            ("debug_challenges", "id", {"unique": True}),
            ("debug_challenges", [("technology", 1), ("difficulty", 1), ("mistake_category", 1)], {}),
            ("debug_submissions", [("student_id", 1), ("timestamp", -1)], {}),
            ("debug_submissions", [("student_id", 1), ("challenge_id", 1)], {}),
            ("debug_profiles", "student_id", {"unique": True}),
            ("debug_workspaces", [("student_id", 1), ("challenge_id", 1)], {"unique": True}),
            ("debug_knowledge_base", "id", {"unique": True}),
            ("debug_knowledge_base", [("technology", 1), ("doc_type", 1)], {}),
            ("debug_api_logs", [("timestamp", -1)], {}),
            ("debug_api_logs", "correlation_id", {}),
            ("debug_hint_events", [("student_id", 1), ("timestamp", -1)], {}),
            ("reverse_classroom_sessions", "id", {"unique": True}),
            ("reverse_classroom_sessions", [("student_id", 1), ("updated_at", -1)], {}),
            ("reverse_classroom_kb", "id", {"unique": True}),
            ("reverse_classroom_kb", [("subject", 1), ("topic", 1)], {}),
            ("reverse_classroom_profiles", "student_id", {"unique": True}),
            ("mentor_conversations", "user_id", {"unique": True}),
            ("mentor_roadmaps", "user_id", {"unique": True}),
            ("learning_checks", [("learner", 1), ("version", 1), ("question", 1)], {"unique": True}),
            ("learning_attempts", [("learner", 1), ("version", 1)], {}),
            ("learning_attempts", "id", {"unique": True}),
        ]
        for coll, keys, opts in index_specs:
            try:
                await self.db[coll].create_index(keys, **opts)
            except PyMongoError:
                pass


db_manager = DatabaseManager()


def get_db() -> Any:
    return db_manager.db
