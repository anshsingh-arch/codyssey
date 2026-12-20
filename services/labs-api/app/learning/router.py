"""Unified Temple Classroom learning routes (/api/learning/*) inside labs-api.

Supports both authenticated JWT learners (syncing completion & XP to their Codyssey
dashboard/leaderboard) and anonymous browser UUID v4 learners via `X-Codyssey-Learner`.
"""
from __future__ import annotations

import asyncio
from collections import deque
from datetime import datetime, timezone
from threading import Lock
from time import monotonic
from typing import Any, Dict, Optional, Tuple
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, ValidationError
from starlette.concurrency import run_in_threadpool

from app.core.security import decode_access_token
from app.db.database import get_db
from app.learning.coach import choose_explanation
from app.learning.curriculum import ANSWERS, COACHING, EXERCISE, TOPIC
from app.learning.evaluator import LessonError, evaluate, off_by_one_pattern, parse
from app.services.xp_service import award_user_xp

router = APIRouter(prefix="/api/learning", tags=["Temple Classroom Learning"])

HIDDEN = ((), (37,), (-8, 0, -8, 12, 37), (2, -1))
TEMPLE_LAB_ID = f"temple:{TOPIC['id']}"
TEMPLE_COMPLETION_XP = 100

rate_lock = Lock()
requests: deque[float] = deque()
hint_lock = asyncio.Lock()


class Submission(BaseModel):
    source: str = Field(max_length=4096)
    submit: bool = False


class Answer(BaseModel):
    question: str = Field(max_length=24)
    value: int = Field(strict=True)


def limit_requests() -> None:
    now = monotonic()
    with rate_lock:
        while requests and requests[0] <= now - 60:
            requests.popleft()
        if len(requests) >= 100:
            raise HTTPException(429, "The local lab is busy. Try again shortly.")
        requests.append(now)


async def resolve_learner(request: Request, db: Any) -> Tuple[str, Optional[Dict[str, Any]]]:
    """Resolve authenticated JWT user first, falling back to UUID v4 header."""
    auth_header = request.headers.get("authorization", "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        user_id = decode_access_token(token) if token else None
        if not user_id:
            raise HTTPException(401, "Invalid or expired authentication token.")
        user_doc = await db["users"].find_one({"id": user_id})
        if not user_doc:
            raise HTTPException(401, "Invalid or expired authentication token.")
        return f"user:{user_id}", user_doc

    try:
        key = UUID(request.headers.get("x-codyssey-learner", ""), version=None)
        if key.version != 4:
            raise ValueError
        return key.hex, None
    except ValueError:
        raise HTTPException(400, "A browser learning session is required.") from None


async def read_body(request: Request, model: type[BaseModel]) -> Any:
    limit_requests()
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > 12_288:
            raise HTTPException(413, "The learning request is too large.")
        data.extend(chunk)
    try:
        return model.model_validate_json(data)
    except ValidationError:
        raise HTTPException(422, "Check the exercise request fields.") from None


async def progress_for(db: Any, learner: str) -> Dict[str, Any]:
    check_docs = (
        await db["learning_checks"]
        .find({"learner": learner, "version": TOPIC["version"]})
        .to_list(length=50)
    )
    checks = [d["question"] for d in check_docs if d.get("question")]

    attempt_docs = (
        await db["learning_attempts"]
        .find({"learner": learner, "version": EXERCISE["version"]})
        .to_list(length=500)
    )
    passed = any(bool(a.get("passed")) for a in attempt_docs)
    attempts = len(attempt_docs)
    return {
        "checks": checks,
        "practicePassed": passed,
        "attempts": attempts,
        "lessonComplete": len(checks) == len(ANSWERS) and passed,
    }


async def _sync_temple_completion_xp(db: Any, user: Optional[Dict[str, Any]]) -> None:
    """Credit XP & mark Temple Classroom lab complete once for authenticated learners."""
    if not user:
        return
    await award_user_xp(
        db,
        user,
        TEMPLE_COMPLETION_XP,
        add_completed_lab=TEMPLE_LAB_ID,
    )


@router.get("/topic")
async def get_topic() -> Dict[str, Any]:
    return {"topic": TOPIC, "exercise": EXERCISE}


@router.get("/progress")
async def get_progress(request: Request, db: Any = Depends(get_db)) -> Dict[str, Any]:
    learner, _ = await resolve_learner(request, db)
    return await progress_for(db, learner)


@router.post("/answer")
async def post_answer(request: Request, db: Any = Depends(get_db)) -> Dict[str, Any]:
    learner, user = await resolve_learner(request, db)
    body: Answer = await read_body(request, Answer)
    if body.question not in ANSWERS:
        raise HTTPException(404, "Knowledge check not found.")

    correct_value, explanation = ANSWERS[body.question]
    correct = body.value == correct_value
    if correct:
        existing = await db["learning_checks"].find_one(
            {"learner": learner, "version": TOPIC["version"], "question": body.question}
        )
        if not existing:
            await db["learning_checks"].insert_one(
                {
                    "learner": learner,
                    "version": TOPIC["version"],
                    "question": body.question,
                    "created_at": datetime.now(timezone.utc),
                }
            )

    alternatives = {
        "first": "Imagine moving zero spaces from the start of the list.",
        "last": "Number the positions one at a time, starting at zero, and inspect the last label.",
        "empty": "Imagine a row of empty slots with no elements to visit.",
    }
    message, provider = await choose_explanation(
        body.question, correct, [explanation, alternatives[body.question]]
    )
    prog = await progress_for(db, learner)
    if prog["lessonComplete"]:
        await _sync_temple_completion_xp(db, user)
    return {
        "correct": correct,
        "explanation": message,
        "mode": provider,
        "progress": prog,
    }


def _evaluate_submission_sync(source: str, submit: bool) -> Tuple[Dict[str, Any], Optional[bool], str]:
    hidden_passed: Optional[bool] = None
    try:
        tree = parse(source)
        result = evaluate(tree, TOPIC["example"])
        if submit and result["status"] == "passed":
            hidden_passed = all(
                evaluate(tree, values)["status"] == "passed" for values in HIDDEN
            )
        status = result["status"]
        evidence = (
            "off-by-one"
            if status == "index_error" and off_by_one_pattern(tree)
            else "output"
            if status == "failed" or hidden_passed is False
            else "general"
        )
    except LessonError as error:
        result = {
            "status": error.category,
            "stdout": "",
            "stderr": error.message,
            "line": error.line,
            "durationMs": None,
        }
        evidence = {"syntax_error": "syntax", "unsupported": "unsupported"}.get(
            error.category, "general"
        )
    return result, hidden_passed, evidence


@router.post("/run")
async def post_run(request: Request, db: Any = Depends(get_db)) -> Dict[str, Any]:
    learner, user = await resolve_learner(request, db)
    body: Submission = await read_body(request, Submission)
    result, hidden_passed, evidence = await run_in_threadpool(
        _evaluate_submission_sync, body.source, body.submit
    )
    attempt = uuid4().hex
    await db["learning_attempts"].insert_one(
        {
            "id": attempt,
            "learner": learner,
            "version": EXERCISE["version"],
            "status": result["status"],
            "evidence": evidence,
            "passed": hidden_passed is True,
            "hints": 0,
            "created_at": datetime.now(timezone.utc),
        }
    )
    prog = await progress_for(db, learner)
    if prog["lessonComplete"]:
        await _sync_temple_completion_xp(db, user)
    return {
        **result,
        "executionId": attempt,
        "attemptId": attempt,
        "publicPassed": result["status"] == "passed",
        "hiddenPassed": hidden_passed,
        "progress": prog,
    }


@router.post("/attempt/{attempt}/hint")
async def post_hint(
    attempt: UUID, request: Request, db: Any = Depends(get_db)
) -> Dict[str, Any]:
    limit_requests()
    learner, _ = await resolve_learner(request, db)
    async with hint_lock:
        record = await db["learning_attempts"].find_one(
            {"id": attempt.hex, "learner": learner}
        )
        if record is None:
            raise HTTPException(404, "Attempt not found.")
        evidence = str(record.get("evidence") or "general")
        used = int(record.get("hints") or 0)
        options = COACHING.get(evidence, COACHING["general"])
        if used >= len(options):
            return {
                "tier": len(options),
                "message": "Try another edit and run it to get fresh feedback.",
                "exhausted": True,
            }
        await db["learning_attempts"].update_one(
            {"id": attempt.hex, "learner": learner},
            {"$inc": {"hints": 1}},
        )
    return {"tier": used + 1, "message": options[used], "exhausted": False}
