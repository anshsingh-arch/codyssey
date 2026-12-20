"""Personalised AI Course Studio service.

Generates structured multi-module courses backed by comment/rating-ranked YouTube videos,
three-depth handwritten-style study notes (`quick`, `detailed`, `exam`), synced timestamped
transcripts, and server-graded Understanding Checks with atomic XP awards.
"""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid

from app.core.exceptions import AppException
from app.debugging import groq_client
from app.schemas.course import (
    CourseCompleteResponse,
    CourseGenerateRequest,
    CourseModule,
    CourseModuleNotes,
    CourseNotesUpdateRequest,
    CourseProgressUpdateRequest,
    CourseQuizSubmitRequest,
    CourseQuizSubmitResponse,
    CourseRecord,
    CourseVideoCandidate,
    KnowledgeLevel,
    NoteBlock,
    NotesDepthMode,
    QuizQuestion,
    TranscriptCue,
)
from app.services.xp_service import award_user_xp
from app.services.youtube_ranker import rank_youtube_videos_for_module


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _format_ts(seconds: int) -> str:
    s = max(0, int(seconds))
    mins = s // 60
    rem = s % 60
    return f"{mins:02d}:{rem:02d}"


def _module_count_for_time(study_time_minutes: int) -> int:
    if study_time_minutes <= 60:
        return 3
    if study_time_minutes <= 150:
        return 4
    return 5


def _search_strategy_label(preferred_language: str) -> str:
    low = preferred_language.lower()
    if "english" in low and "hinglish" not in low:
        return "Ranked top English tutorials by viewer comments, like ratio, and clarity."
    primary = preferred_language.split("(")[0].strip() or "Preferred language"
    return f"Searched {primary} + English in parallel, keeping {primary} primary and ranking by viewer comments & ratings."


def _code_example_for_topic(topic: str, phase_idx: int) -> str:
    low = topic.lower()
    if "decorator" in low:
        if phase_idx == 0:
            return (
                "from functools import wraps\n\n"
                "def trace_calls(fn):\n"
                "    @wraps(fn)\n"
                "    def wrapper(*args, **kwargs):\n"
                "        print(f'Calling {fn.__name__}')\n"
                "        return fn(*args, **kwargs)\n"
                "    return wrapper\n\n"
                "@trace_calls\n"
                "def greet(name: str) -> str:\n"
                "    return f'Hello, {name}!'"
            )
        return (
            "import time\n"
            "from functools import wraps\n\n"
            "def retry(max_attempts: int = 3):\n"
            "    def decorator(fn):\n"
            "        @wraps(fn)\n"
            "        def wrapper(*args, **kwargs):\n"
            "            for attempt in range(1, max_attempts + 1):\n"
            "                try:\n"
            "                    return fn(*args, **kwargs)\n"
            "                except RuntimeError:\n"
            "                    if attempt == max_attempts:\n"
            "                        raise\n"
            "        return wrapper\n"
            "    return decorator"
        )
    if "react" in low or "hook" in low or "frontend" in low:
        return (
            "import { useEffect, useState } from 'react'\n\n"
            "export function useDebouncedValue<T>(value: T, delayMs = 250): T {\n"
            "  const [debounced, setDebounced] = useState(value)\n"
            "  useEffect(() => {\n"
            "    const id = window.setTimeout(() => setDebounced(value), delayMs)\n"
            "    return () => window.clearTimeout(id)\n"
            "  }, [value, delayMs])\n"
            "  return debounced\n"
            "}"
        )
    if "sql" in low or "database" in low or "postgres" in low:
        return (
            "CREATE INDEX CONCURRENTLY idx_orders_user_created\n"
            "  ON orders (user_id, created_at DESC);\n\n"
            "EXPLAIN ANALYZE\n"
            "SELECT id, total_cents, status\n"
            "FROM orders\n"
            "WHERE user_id = $1\n"
            "ORDER BY created_at DESC\n"
            "LIMIT 20;"
        )
    if "fastapi" in low or "api" in low or "backend" in low:
        return (
            "from fastapi import APIRouter, Depends, HTTPException\n\n"
            "router = APIRouter(prefix='/items')\n\n"
            "@router.get('/{item_id}')\n"
            "async def read_item(item_id: str, repo = Depends(get_repo)):\n"
            "    item = await repo.find_by_id(item_id)\n"
            "    if not item:\n"
            "        raise HTTPException(status_code=404, detail='Item not found')\n"
            "    return item"
        )
    if any(k in low for k in ("dsa", "algorithm", "array", "window", "pointer", "dp", "graph", "tree")):
        return (
            "def two_sum(nums: list[int], target: int) -> tuple[int, int]:\n"
            "    seen: dict[int, int] = {}\n"
            "    for idx, value in enumerate(nums):\n"
            "        complement = target - value\n"
            "        if complement in seen:\n"
            "            return (seen[complement], idx)\n"
            "        seen[value] = idx\n"
            "    return (-1, -1)"
        )
    safe_fn = re.sub(r"[^a-z0-9]+", "_", low).strip("_") or "concept"
    return (
        f"def apply_{safe_fn[:24]}(items: list[dict]) -> list[dict]:\n"
        "    \"\"\"Clean, testable step-by-step pattern.\"\"\"\n"
        "    validated = [item for item in items if item.get('active')]\n"
        "    return sorted(validated, key=lambda row: row.get('score', 0), reverse=True)"
    )


def _build_notes_for_mode(
    topic: str,
    module_title: str,
    objective: str,
    video: CourseVideoCandidate,
    mode: NotesDepthMode,
    module_index: int,
    level: KnowledgeLevel,
) -> CourseModuleNotes:
    max_s = max(240, min(video.duration_seconds - 30, 1800))
    t0 = 0
    t1 = max(45, int(max_s * 0.22))
    t2 = max(120, int(max_s * 0.52))
    t3 = max(200, int(max_s * 0.78))
    code_sample = _code_example_for_topic(topic, module_index)

    if mode == "quick":
        sections = [
            NoteBlock(
                id=f"m{module_index}-q1",
                heading=f"1. Core Intuition — {module_title}",
                timestamp_label=_format_ts(t0),
                timestamp_seconds=t0,
                body=f"{topic} solves recurring code structure problems by separating core logic from reusable behavior. Start by identifying inputs, state transitions, and expected invariants.",
                bullets=[
                    f"Primary goal: {objective}",
                    f"Best watched at 1.0x–1.25x in {video.language} ({video.channel}).",
                ],
                callout="Mental model: always trace one concrete example by hand before abstracting.",
            ),
            NoteBlock(
                id=f"m{module_index}-q2",
                heading="2. Essential Pattern & Syntax",
                timestamp_label=_format_ts(t2),
                timestamp_seconds=t2,
                body=f"Focus on the minimal working template for {topic} at {level} level and verify edge cases immediately.",
                bullets=[
                    "Keep helper boundaries explicit and side-effect free.",
                    "Preserve metadata, readability, and predictable error paths.",
                ],
                code_snippet=code_sample,
            ),
        ]
    elif mode == "exam":
        sections = [
            NoteBlock(
                id=f"m{module_index}-e1",
                heading=f"1. High-Yield Definitions ({topic})",
                timestamp_label=_format_ts(t0),
                timestamp_seconds=t0,
                body=f"Exam & interview checklist for {module_title}: be able to define the core mechanism in two sentences and contrast it with naive alternatives.",
                bullets=[
                    f"Key concept: {objective}",
                    "Complexity / overhead: analyze both runtime cost and readability tradeoff.",
                    "Never skip edge inputs (empty inputs, exceptions, argument forwarding).",
                ],
                callout="Interview prompt: 'Why use this abstraction instead of repeating logic inline?'",
            ),
            NoteBlock(
                id=f"m{module_index}-e2",
                heading="2. Common Pitfalls & Debug Traps",
                timestamp_label=_format_ts(t1),
                timestamp_seconds=t1,
                body=f"Most mistakes in {topic} happen at boundaries: lost metadata, unintended shared state, or incorrect evaluation order.",
                bullets=[
                    "Trace execution order line by line before trusting output.",
                    "Write one failing edge-case test before declaring the solution complete.",
                ],
                code_snippet=code_sample,
            ),
            NoteBlock(
                id=f"m{module_index}-e3",
                heading="3. Rapid Recall Summary",
                timestamp_label=_format_ts(t3),
                timestamp_seconds=t3,
                body=f"Close the notes and rewrite the core {topic} snippet from memory in under 3 minutes, then explain it aloud in Reverse Classroom.",
                bullets=[
                    "Step 1: State the problem and invariant.",
                    "Step 2: Sketch the clean signature & flow.",
                    "Step 3: Walk through a boundary case.",
                ],
            ),
        ]
    else:
        sections = [
            NoteBlock(
                id=f"m{module_index}-d1",
                heading="1. Concept Explanations",
                timestamp_label=_format_ts(t0),
                timestamp_seconds=t0,
                body=(
                    f"{module_title} builds the foundation for mastering {topic}. "
                    f"Instead of duplicating boilerplate across modules, we structure behavior cleanly so every unit stays focused, testable, and easy to reason about."
                ),
                bullets=[
                    f"Why it matters: {objective}",
                    f"Viewer highlight ({video.channel}): {video.viewer_signal}",
                    f"Target depth: tailored for {level} learners.",
                ],
                callout=f"Tip: Pause at {_format_ts(t1)} and predict the output before resuming.",
            ),
            NoteBlock(
                id=f"m{module_index}-d2",
                heading="2. Step-by-Step Code Walkthrough",
                timestamp_label=_format_ts(t1),
                timestamp_seconds=t1,
                body=(
                    f"Follow how inputs flow through each layer of {topic}. Notice how arguments, return values, and clean boundaries work together without mutating unexpected state."
                ),
                bullets=[
                    "Trace the call signature first so parameter forwarding is crystal clear.",
                    "Isolate helper state so repeated invocations behave deterministically.",
                    "Verify return types and error handling paths on malformed input.",
                ],
                code_snippet=code_sample,
            ),
            NoteBlock(
                id=f"m{module_index}-d3",
                heading="3. Real-World Implementation & Edge Cases",
                timestamp_label=_format_ts(t2),
                timestamp_seconds=t2,
                body=(
                    f"In production systems, {topic} shines when paired with logging, retries, validation, or caching—provided you guard against hidden side effects."
                ),
                bullets=[
                    "Keep execution order explicit when stacking or composing multiple layers.",
                    "Document invariants and write focused unit tests covering both happy and failure paths.",
                    "Benchmark hot paths before adding unnecessary indirection.",
                ],
                callout="Practice action: Open Coding Labs or Reverse Classroom after this lesson to cement recall.",
            ),
            NoteBlock(
                id=f"m{module_index}-d4",
                heading="4. Key Takeaways & Next Steps",
                timestamp_label=_format_ts(t3),
                timestamp_seconds=t3,
                body=(
                    f"You should now be able to read, trace, and author clean {topic} implementations independently, and spot subtle bugs during code reviews."
                ),
                bullets=[
                    "Complete the 3-question Understanding Check to earn +25 XP.",
                    "Mark the lesson complete (+50 XP) to advance your Codyssey roadmap.",
                ],
            ),
        ]

    return CourseModuleNotes(
        mode=mode,
        title=f"{topic} — Study Notes",
        learning_objective=objective,
        source_label="Generated from lesson structure and transcript.",
        sections=sections,
        highlighted_ids=[],
        bookmarked=False,
        personal_notes="",
    )


def _build_transcript(
    topic: str,
    module_title: str,
    objective: str,
    video: CourseVideoCandidate,
    module_index: int,
) -> List[TranscriptCue]:
    max_s = max(240, min(video.duration_seconds - 20, 1800))
    fractions = [0.0, 0.14, 0.28, 0.44, 0.60, 0.76, 0.90]
    tags = [
        "Introduction",
        "Mental Model",
        "Core Syntax",
        "Live Walkthrough",
        "Edge Cases",
        "Production Pattern",
        "Recap",
    ]
    lines = [
        f"Welcome to {module_title}. In this lesson we break down {topic} from first principles so you can use it with confidence.",
        f"Our primary objective is clear: {objective} Let's start with why the naive approach quickly gets repetitive as codebases grow.",
        f"Look closely at the core syntax here. Notice how we pass inputs cleanly and keep every helper responsibility narrow and readable.",
        f"Let's trace a live execution step by step: watch what happens on first evaluation versus when the logic actually runs at call time.",
        f"Here is a classic mistake learners hit with {topic}—forgetting boundary conditions or losing metadata. Let's inspect how to fix it cleanly.",
        f"Now let's apply this to a realistic engineering scenario where reliability, clarity, and maintainability really matter.",
        f"To wrap up {module_title}: review the handwritten study notes, test yourself in Understanding Check, and practice modifying the snippet.",
    ]
    cues: List[TranscriptCue] = []
    for idx, (frac, tag, text) in enumerate(zip(fractions, tags, lines)):
        sec = int(max_s * frac)
        cues.append(
            TranscriptCue(
                id=f"m{module_index}-cue-{idx + 1}",
                timestamp_label=_format_ts(sec),
                timestamp_seconds=sec,
                speaker=video.channel,
                topic_tag=tag,
                text=text,
            )
        )
    return cues


def _build_quiz(topic: str, module_title: str, objective: str, module_index: int) -> List[QuizQuestion]:
    low = topic.lower()
    if "decorator" in low and module_index == 0:
        return [
            QuizQuestion(
                id=f"m{module_index}-q1",
                question="What does a Python decorator fundamentally take as input and return?",
                options=[
                    "Takes a callable (function/class) and returns a wrapped or modified callable",
                    "Takes only integer arguments and returns a tuple",
                    "Compiles Python directly to machine code at import time",
                    "Replaces the global interpreter lock with threads",
                ],
                correct_index=0,
                explanation="A decorator is a higher-order callable that wraps another callable to extend behavior without modifying its body.",
            ),
            QuizQuestion(
                id=f"m{module_index}-q2",
                question="Why should wrapper functions inside decorators use `@functools.wraps(fn)`?",
                options=[
                    "It makes recursion infinite",
                    "It preserves the original function's `__name__`, `__doc__`, and signature metadata",
                    "It converts synchronous functions into async coroutines",
                    "It disables exception tracebacks",
                ],
                correct_index=1,
                explanation="Without `@wraps(fn)`, introspection tools, debuggers, and docs see `wrapper` instead of the wrapped function's identity.",
            ),
            QuizQuestion(
                id=f"m{module_index}-q3",
                question="When does the decorator function itself execute in `@my_decorator\\ndef solve(): ...`?",
                options=[
                    "Only when `solve()` throws an exception",
                    "Immediately at function definition / import time",
                    "Only after garbage collection",
                    "Never unless called with `eval()`",
                ],
                correct_index=1,
                explanation="Python evaluates `solve = my_decorator(solve)` at definition time; the inner `wrapper` runs each time `solve()` is called.",
            ),
        ]

    return [
        QuizQuestion(
            id=f"m{module_index}-q1",
            question=f"What is the primary engineering goal of {module_title}?",
            options=[
                objective,
                f"Avoid writing tests or type checks when using {topic}",
                "Duplicate identical boilerplate across every module",
                "Skip boundary inputs to optimize development speed",
            ],
            correct_index=0,
            explanation=f"This module centers on a concrete capability: {objective}",
        ),
        QuizQuestion(
            id=f"m{module_index}-q2",
            question=f"Which habit prevents the most common bugs when implementing {topic}?",
            options=[
                "Ignoring error paths until production",
                "Tracing execution order and validating edge cases with a focused test",
                "Relying on global mutable state everywhere",
                "Copying snippets without checking signatures or complexity",
            ],
            correct_index=1,
            explanation="Tracing data flow step by step and checking edge inputs catches subtle bugs before they compound.",
        ),
        QuizQuestion(
            id=f"m{module_index}-q3",
            question=f"How should you verify true mastery after finishing {module_title}?",
            options=[
                "Passive re-reading without writing code",
                "Re-implementing the core pattern from scratch and explaining tradeoffs aloud",
                "Memorizing line numbers from a single video",
                "Skipping straight past practical exercises",
            ],
            correct_index=1,
            explanation="Active recall—coding from memory and explaining why tradeoffs work—locks conceptual depth.",
        ),
    ]


def _default_module_blueprint(
    topic: str,
    level: KnowledgeLevel,
    learning_goal: str,
    count: int,
) -> List[Dict[str, str]]:
    clean = topic.strip()
    blueprint = [
        {
            "title": f"Introduction to {clean}",
            "description": f"Learn what {clean} is, why engineers rely on it, and build a crisp mental model.",
            "objective": f"Understand the core concept of {clean} and its foundational syntax.",
        },
        {
            "title": f"Hands-On {clean} Implementation",
            "description": f"Walk through practical patterns, step-by-step code, and debugging traps for {clean}.",
            "objective": f"Implement {clean} cleanly across realistic {level}-level scenarios.",
        },
        {
            "title": f"Edge Cases, Tradeoffs & Architecture in {clean}",
            "description": f"Master boundary conditions, performance considerations, and idiomatic composition.",
            "objective": f"Diagnose pitfalls and choose optimal {clean} patterns under constraints.",
        },
        {
            "title": f"Production Project & Interview Synthesis — {clean}",
            "description": f"Apply {clean} end-to-end toward your goal: {learning_goal}.",
            "objective": f"Synthesize {clean} in a real workflow and defend design choices confidently.",
        },
        {
            "title": f"Mastery Capstone & Speed Revision — {clean}",
            "description": f"Consolidate high-yield patterns, refactorings, and rapid exam/interview drills.",
            "objective": f"Recall and implement key {clean} architectures cleanly without hints.",
        },
    ]
    return blueprint[:count]


async def _try_groq_blueprint(
    req: CourseGenerateRequest,
    module_count: int,
) -> Optional[List[Dict[str, str]]]:
    if not groq_client.is_configured():
        return None
    prompt = (
        f"Design a concise {module_count}-module technical study syllabus for the topic '{req.topic}'.\n"
        f"Learner level: {req.knowledge_level}. Preferred language: {req.preferred_language}. "
        f"Learning goal: {req.learning_goal}. Study budget: {req.study_time_minutes} minutes.\n"
        'Return strict JSON: {"modules": [{"title": "...", "description": "...", "objective": "..."}]}. '
        "Keep titles under 60 chars, descriptions under 130 chars, objectives under 110 chars."
    )
    raw = await groq_client.chat_json(
        [
            {"role": "system", "content": "You are a senior computer science curriculum architect. Respond with JSON only."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.3,
        max_tokens=700,
        timeout=15.0,
    )
    if not isinstance(raw, dict):
        return None
    items = raw.get("modules")
    if not isinstance(items, list) or len(items) < 2:
        return None
    cleaned: List[Dict[str, str]] = []
    for item in items[:module_count]:
        if not isinstance(item, dict):
            continue
        title = str(item.get("title") or "").strip()[:90]
        desc = str(item.get("description") or "").strip()[:180]
        obj = str(item.get("objective") or "").strip()[:160]
        if title and desc and obj:
            cleaned.append({"title": title, "description": desc, "objective": obj})
    return cleaned if len(cleaned) >= 2 else None


def _recompute_course_stats(course: Dict[str, Any]) -> Dict[str, Any]:
    modules = course.get("modules", [])
    total = len(modules)
    completed = sum(1 for m in modules if m.get("completed"))
    pct = round((completed / total) * 100) if total > 0 else 0
    course["completed_modules"] = completed
    course["total_modules"] = total
    course["progress_percent"] = pct
    course["updated_at"] = _now_iso()
    return course


async def generate_course(
    db: Any,
    user: Dict[str, Any],
    req: CourseGenerateRequest,
) -> CourseRecord:
    topic = req.topic.strip()
    if len(topic) < 2:
        raise AppException(400, "Please enter a valid course topic.", "INVALID_TOPIC")

    module_count = _module_count_for_time(req.study_time_minutes)
    groq_modules = await _try_groq_blueprint(req, module_count)
    used_groq = groq_modules is not None
    blueprints = groq_modules or _default_module_blueprint(
        topic, req.knowledge_level, req.learning_goal, module_count
    )

    used_video_ids: set[str] = set()
    used_live_youtube = False
    modules: List[CourseModule] = []
    per_module_mins = max(15, round(req.study_time_minutes / max(1, len(blueprints))))

    for idx, bp in enumerate(blueprints):
        ranked, live_yt = await rank_youtube_videos_for_module(
            topic=topic,
            module_title=bp["title"],
            preferred_language=req.preferred_language,
            module_index=idx,
            used_video_ids=used_video_ids,
        )
        used_live_youtube = used_live_youtube or live_yt
        primary = ranked[0]
        used_video_ids.add(primary.video_id)

        notes_by_mode = {
            mode: _build_notes_for_mode(
                topic=topic,
                module_title=bp["title"],
                objective=bp["objective"],
                video=primary,
                mode=mode,  # type: ignore[arg-type]
                module_index=idx,
                level=req.knowledge_level,
            )
            for mode in ("quick", "detailed", "exam")
        }
        transcript = _build_transcript(
            topic=topic,
            module_title=bp["title"],
            objective=bp["objective"],
            video=primary,
            module_index=idx,
        )
        quiz = _build_quiz(topic, bp["title"], bp["objective"], idx)

        modules.append(
            CourseModule(
                id=f"mod-{idx + 1}-{uuid.uuid4().hex[:6]}",
                index=idx + 1,
                title=bp["title"],
                description=bp["description"],
                objective=bp["objective"],
                estimated_minutes=per_module_mins,
                video=primary,
                alternatives=ranked,
                active_alternative_index=0,
                completed=False,
                watched_percent=0,
                notes_by_mode=notes_by_mode,
                transcript=transcript,
                quiz=quiz,
                quiz_passed=False,
                quiz_best_score=0,
            )
        )

    ai_provider = (
        "youtube+groq"
        if used_live_youtube and used_groq
        else "youtube"
        if used_live_youtube
        else "groq"
        if used_groq
        else "curated_ai"
    )
    now = _now_iso()
    record = CourseRecord(
        id=f"course-{uuid.uuid4().hex[:10]}",
        user_id=user["id"],
        topic=topic,
        title=f"{topic} — Personalised Path",
        subtitle=f"{req.knowledge_level.capitalize()} track · {req.study_time_minutes} mins · {req.preferred_language}",
        preferred_language=req.preferred_language,
        knowledge_level=req.knowledge_level,
        learning_goal=req.learning_goal,
        study_time_minutes=req.study_time_minutes,
        search_strategy=_search_strategy_label(req.preferred_language),
        ai_provider=ai_provider,
        modules=modules,
        completed_modules=0,
        total_modules=len(modules),
        progress_percent=0,
        created_at=now,
        updated_at=now,
    )
    doc = record.model_dump()
    await db["courses"].insert_one(doc)
    return record


async def list_courses(db: Any, user: Dict[str, Any]) -> List[CourseRecord]:
    docs = (
        await db["courses"]
        .find({"user_id": user["id"]})
        .sort("updated_at", -1)
        .to_list(length=30)
    )
    if not docs:
        starter = await generate_course(
            db,
            user,
            CourseGenerateRequest(
                topic="Python Decorators",
                preferred_language="Hindi (Prioritised)",
                knowledge_level="beginner",
                learning_goal="Understand concepts and implement them",
                study_time_minutes=120,
            ),
        )
        return [starter]
    return [CourseRecord(**{k: v for k, v in d.items() if k != "_id"}) for d in docs]


async def get_course(db: Any, user: Dict[str, Any], course_id: str) -> CourseRecord:
    doc = await db["courses"].find_one({"id": course_id, "user_id": user["id"]})
    if not doc:
        raise AppException(404, "Course not found.", "COURSE_NOT_FOUND")
    return CourseRecord(**{k: v for k, v in doc.items() if k != "_id"})


async def _find_course_and_module(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
) -> Tuple[Dict[str, Any], int]:
    doc = await db["courses"].find_one({"id": course_id, "user_id": user["id"]})
    if not doc:
        raise AppException(404, "Course not found.", "COURSE_NOT_FOUND")
    modules = doc.get("modules", [])
    for idx, mod in enumerate(modules):
        if mod.get("id") == module_id:
            return doc, idx
    raise AppException(404, "Module not found.", "MODULE_NOT_FOUND")


async def replace_module_video(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
) -> CourseRecord:
    doc, mod_idx = await _find_course_and_module(db, user, course_id, module_id)
    mod = doc["modules"][mod_idx]
    alts = mod.get("alternatives") or []
    if len(alts) > 1:
        next_idx = (int(mod.get("active_alternative_index", 0)) + 1) % len(alts)
        mod["active_alternative_index"] = next_idx
        mod["video"] = alts[next_idx]
        # Re-sync transcript speaker & timestamps to new video
        new_video = CourseVideoCandidate(**mod["video"])
        existing_notes = mod.get("notes_by_mode") or {}
        refreshed_notes: Dict[str, Any] = {}
        for mode_key in ("quick", "detailed", "exam"):
            rebuilt = _build_notes_for_mode(
                topic=doc["topic"],
                module_title=mod["title"],
                objective=mod["objective"],
                video=new_video,
                mode=mode_key,  # type: ignore[arg-type]
                module_index=mod_idx,
                level=doc.get("knowledge_level", "beginner"),
            ).model_dump()
            prev = existing_notes.get(mode_key) or {}
            rebuilt["highlighted_ids"] = prev.get("highlighted_ids", [])
            rebuilt["bookmarked"] = bool(prev.get("bookmarked", False))
            rebuilt["personal_notes"] = str(prev.get("personal_notes") or "")
            refreshed_notes[mode_key] = rebuilt
        mod["notes_by_mode"] = refreshed_notes
        mod["transcript"] = [
            cue.model_dump()
            for cue in _build_transcript(
                doc["topic"], mod["title"], mod["objective"], new_video, mod_idx
            )
        ]
    _recompute_course_stats(doc)
    await db["courses"].update_one(
        {"id": course_id, "user_id": user["id"]},
        {"$set": {k: v for k, v in doc.items() if k != "_id"}},
    )
    return CourseRecord(**{k: v for k, v in doc.items() if k != "_id"})


async def complete_module(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
) -> CourseCompleteResponse:
    doc, mod_idx = await _find_course_and_module(db, user, course_id, module_id)
    mod = doc["modules"][mod_idx]
    already_completed = bool(mod.get("completed"))
    mod["completed"] = True
    mod["watched_percent"] = max(int(mod.get("watched_percent", 0)), 100)
    _recompute_course_stats(doc)

    await db["courses"].update_one(
        {"id": course_id, "user_id": user["id"]},
        {"$set": {k: v for k, v in doc.items() if k != "_id"}},
    )

    xp_res = await award_user_xp(
        db,
        user,
        0 if already_completed else 50,
        add_completed_lab=f"course:{course_id}:{module_id}",
        xp_event_reason=f"Completed course lesson: {mod.get('title', 'Lesson')}",
    )
    return CourseCompleteResponse(
        course=CourseRecord(**{k: v for k, v in doc.items() if k != "_id"}),
        xp_awarded=int(xp_res.get("xp_awarded", 0)),
        new_xp=int(xp_res.get("xp", user.get("xp", 0))),
        new_level=int(xp_res.get("level", user.get("level", 1))),
    )


async def update_module_progress(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
    req: CourseProgressUpdateRequest,
) -> CourseRecord:
    doc, mod_idx = await _find_course_and_module(db, user, course_id, module_id)
    doc["modules"][mod_idx]["watched_percent"] = max(0, min(100, int(req.watched_percent)))
    _recompute_course_stats(doc)
    await db["courses"].update_one(
        {"id": course_id, "user_id": user["id"]},
        {"$set": {k: v for k, v in doc.items() if k != "_id"}},
    )
    return CourseRecord(**{k: v for k, v in doc.items() if k != "_id"})


async def update_module_notes(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
    req: CourseNotesUpdateRequest,
) -> CourseRecord:
    doc, mod_idx = await _find_course_and_module(db, user, course_id, module_id)
    mod = doc["modules"][mod_idx]
    notes_map = mod.setdefault("notes_by_mode", {})
    mode_key = req.mode

    if req.regenerate or mode_key not in notes_map:
        video = CourseVideoCandidate(**mod["video"])
        regenerated = _build_notes_for_mode(
            topic=doc["topic"],
            module_title=mod["title"],
            objective=mod["objective"],
            video=video,
            mode=mode_key,
            module_index=mod_idx,
            level=doc.get("knowledge_level", "beginner"),
        )
        existing = notes_map.get(mode_key) or {}
        regenerated.personal_notes = str(existing.get("personal_notes") or "")
        regenerated.bookmarked = bool(existing.get("bookmarked", False))
        notes_map[mode_key] = regenerated.model_dump()

    target = notes_map[mode_key]
    if req.highlighted_ids is not None:
        target["highlighted_ids"] = list(dict.fromkeys(req.highlighted_ids))
    if req.bookmarked is not None:
        target["bookmarked"] = bool(req.bookmarked)
    if req.personal_notes is not None:
        target["personal_notes"] = req.personal_notes

    _recompute_course_stats(doc)
    await db["courses"].update_one(
        {"id": course_id, "user_id": user["id"]},
        {"$set": {k: v for k, v in doc.items() if k != "_id"}},
    )
    return CourseRecord(**{k: v for k, v in doc.items() if k != "_id"})


async def submit_module_quiz(
    db: Any,
    user: Dict[str, Any],
    course_id: str,
    module_id: str,
    req: CourseQuizSubmitRequest,
) -> CourseQuizSubmitResponse:
    doc, mod_idx = await _find_course_and_module(db, user, course_id, module_id)
    mod = doc["modules"][mod_idx]
    quiz = mod.get("quiz") or []
    if not quiz:
        raise AppException(400, "No understanding check available for this module.", "NO_QUIZ")

    correct = 0
    feedback: List[Dict[str, object]] = []
    for idx, q in enumerate(quiz):
        chosen = req.answers[idx] if idx < len(req.answers) else -1
        expected = int(q.get("correct_index", 0))
        is_ok = chosen == expected
        if is_ok:
            correct += 1
        feedback.append(
            {
                "question_id": q.get("id", f"q-{idx}"),
                "chosen_index": chosen,
                "correct_index": expected,
                "is_correct": is_ok,
                "explanation": q.get("explanation", ""),
            }
        )

    total = len(quiz)
    score_pct = round((correct / total) * 100) if total > 0 else 0
    passed = score_pct >= 66
    was_passed = bool(mod.get("quiz_passed"))
    mod["quiz_best_score"] = max(int(mod.get("quiz_best_score", 0)), score_pct)
    if passed:
        mod["quiz_passed"] = True
    _recompute_course_stats(doc)

    await db["courses"].update_one(
        {"id": course_id, "user_id": user["id"]},
        {"$set": {k: v for k, v in doc.items() if k != "_id"}},
    )

    xp_res = await award_user_xp(
        db,
        user,
        25 if (passed and not was_passed) else 0,
        add_completed_lab=f"course_quiz:{course_id}:{module_id}" if passed else None,
        xp_event_reason=f"Passed understanding check: {mod.get('title', 'Lesson')}",
    )

    return CourseQuizSubmitResponse(
        score_percent=score_pct,
        correct_count=correct,
        total_questions=total,
        passed=passed,
        xp_awarded=int(xp_res.get("xp_awarded", 0)),
        new_xp=int(xp_res.get("xp", user.get("xp", 0))),
        new_level=int(xp_res.get("level", user.get("level", 1))),
        feedback=feedback,
        course=CourseRecord(**{k: v for k, v in doc.items() if k != "_id"}),
    )


async def delete_course(db: Any, user: Dict[str, Any], course_id: str) -> Dict[str, str]:
    existing = await db["courses"].find_one({"id": course_id, "user_id": user["id"]})
    if not existing:
        raise AppException(404, "Course not found.", "COURSE_NOT_FOUND")
    await db["courses"].delete_one({"id": course_id, "user_id": user["id"]})
    return {"status": "deleted", "id": course_id}
