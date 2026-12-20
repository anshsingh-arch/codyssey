"""Atomic, race-free XP, level, progress, and leaderboard updates across all DB modes."""
from __future__ import annotations

import asyncio
from datetime import datetime, timezone
from typing import Any, Dict, Optional
import weakref

from app.core.cache import ttl_cache

_user_locks: "weakref.WeakValueDictionary[str, asyncio.Lock]" = weakref.WeakValueDictionary()


def _lock_for(user_id: str) -> asyncio.Lock:
    lock = _user_locks.get(user_id)
    if lock is None:
        lock = asyncio.Lock()
        _user_locks[user_id] = lock
    return lock


async def award_user_xp(
    db: Any,
    user: Dict[str, Any],
    xp_delta: int,
    *,
    level_step: int = 250,
    add_solved_problem: Optional[str] = None,
    add_completed_lab: Optional[str] = None,
    add_completed_project: Optional[str] = None,
    extra_progress_set: Optional[Dict[str, Any]] = None,
    xp_event_reason: Optional[str] = None,
) -> Dict[str, Any]:
    """Atomically credit XP & update user, user_progress, and leaderboard_entries.

    - On PostgreSQL JSONB: runs in a single `SELECT ... FOR UPDATE` SQL transaction.
    - On SQLite / MongoDB / Memory: serialized per user via `asyncio.Lock` to prevent
      concurrent lost updates or XP drift.
    """
    user_id = user["id"]
    username = user.get("username", "student")
    full_name = user.get("full_name", username)
    avatar_initials = user.get("avatar_initials", username[:2].upper())
    streak_days = int(user.get("streak_days", 1))
    now = datetime.now(timezone.utc)

    # Delegate directly to Postgres row-locked transaction when running on PostgreSQL
    if hasattr(db, "atomic_award_xp"):
        result = await db.atomic_award_xp(
            user_id=user_id,
            username=username,
            full_name=full_name,
            avatar_initials=avatar_initials,
            streak_days=streak_days,
            xp_delta=xp_delta,
            now=now,
            level_step=level_step,
            add_solved_problem=add_solved_problem,
            add_completed_lab=add_completed_lab,
            add_completed_project=add_completed_project,
            extra_progress_set=extra_progress_set,
            xp_event_reason=xp_event_reason,
        )
        ttl_cache.invalidate("leaderboard:top25", "leaderboard:raw_entries", "leaderboard:weekly_snapshots")
        return result

    async with _lock_for(user_id):
        fresh_user = await db["users"].find_one({"id": user_id}) or user
        progress = await db["user_progress"].find_one({"user_id": user_id}) or {
            "user_id": user_id,
            "solved_problem_ids": [],
            "attempted_problem_ids": [],
            "completed_lab_ids": [],
            "completed_project_ids": [],
            "xp": fresh_user.get("xp", 0),
            "level": fresh_user.get("level", 1),
            "streak_days": streak_days,
        }

        already_done = False
        if add_solved_problem and add_solved_problem in progress.get("solved_problem_ids", []):
            already_done = True
        if add_completed_lab and add_completed_lab in progress.get("completed_lab_ids", []):
            already_done = True
        if add_completed_project and add_completed_project in progress.get("completed_project_ids", []):
            already_done = True

        credited = 0 if (already_done or xp_delta <= 0) else int(xp_delta)
        base_xp = max(int(fresh_user.get("xp", 0)), int(progress.get("xp", 0)))
        new_xp = base_xp + credited
        new_level = max(1, (new_xp // level_step) + 1)

        update_set: Dict[str, Any] = {
            **(extra_progress_set or {}),
            "xp": new_xp,
            "level": new_level,
            "updated_at": now,
        }
        add_to_set: Dict[str, Any] = {}
        if add_solved_problem:
            add_to_set["solved_problem_ids"] = add_solved_problem
        if add_completed_lab:
            add_to_set["completed_lab_ids"] = add_completed_lab
        if add_completed_project:
            add_to_set["completed_project_ids"] = add_completed_project

        prog_update: Dict[str, Any] = {"$set": update_set}
        if add_to_set:
            prog_update["$addToSet"] = add_to_set

        await db["user_progress"].update_one({"user_id": user_id}, prog_update, upsert=True)

        if credited > 0:
            await db["users"].update_one(
                {"id": user_id}, {"$set": {"xp": new_xp, "level": new_level}}
            )

        solved_ids = set(progress.get("solved_problem_ids", []))
        if add_solved_problem:
            solved_ids.add(add_solved_problem)
        completed_labs = set(progress.get("completed_lab_ids", []))
        if add_completed_lab:
            completed_labs.add(add_completed_lab)

        existing_lb = await db["leaderboard_entries"].find_one({"user_id": user_id}) or {}
        problems_solved = max(int(existing_lb.get("problems_solved", 0)), len(solved_ids))
        iso_year, iso_week, _ = now.isocalendar()
        week_key = f"{iso_year}-W{iso_week:02d}"
        same_week = existing_lb.get("weekly_period_key") == week_key
        prev_weekly_xp = int(existing_lb.get("weekly_xp", 0)) if same_week else 0
        prev_weekly_solved = int(existing_lb.get("weekly_problems_solved", 0)) if same_week else 0
        new_weekly_xp = prev_weekly_xp + credited
        new_weekly_solved = prev_weekly_solved + (1 if (add_solved_problem and not already_done) else 0)

        await db["leaderboard_entries"].update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "user_id": user_id,
                    "username": username,
                    "full_name": full_name,
                    "avatar_initials": avatar_initials,
                    "xp": new_xp,
                    "level": new_level,
                    "problems_solved": problems_solved,
                    "streak_days": streak_days,
                    "weekly_period_key": week_key,
                    "weekly_xp": new_weekly_xp,
                    "weekly_problems_solved": new_weekly_solved,
                }
            },
            upsert=True,
        )

        if xp_event_reason and credited > 0:
            await db["devlab_xp_events"].insert_one(
                {"user_id": user_id, "amount": credited, "reason": xp_event_reason, "at": now}
            )

        ttl_cache.invalidate("leaderboard:top25", "leaderboard:raw_entries", "leaderboard:weekly_snapshots")
        return {
            "xp_awarded": credited,
            "xp": new_xp,
            "level": new_level,
            "completed_lab_count": len(completed_labs),
            "problems_solved": len(solved_ids),
        }
