"""Weekly and overall leaderboard aggregation, ranking, and Top-3 gap calculation."""
from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
import math
from typing import Any, Dict, List, Optional, Tuple

from app.core.cache import ttl_cache
from app.schemas.leaderboard import (
    LeaderboardBoardSnapshot,
    LeaderboardComparisonSlot,
    LeaderboardEntry,
    LeaderboardSummaryResponse,
    UserStandingSummary,
    WeeklyChampionRecord,
)

TYPICAL_CHALLENGE_XP = 60


def current_week_key(now: Optional[datetime] = None) -> str:
    dt = now or datetime.now(timezone.utc)
    iso_year, iso_week, _ = dt.isocalendar()
    return f"{iso_year}-W{iso_week:02d}"


def week_window_info(now: Optional[datetime] = None, weeks_ago: int = 0) -> Tuple[str, str]:
    """Return `(iso_week_key, readable_date_range)` for the Monday-Sunday window."""
    dt = (now or datetime.now(timezone.utc)) - timedelta(weeks=weeks_ago)
    monday = dt - timedelta(days=dt.weekday())
    sunday = monday + timedelta(days=6)
    iso_year, iso_week, _ = monday.isocalendar()
    key = f"{iso_year}-W{iso_week:02d}"
    if monday.month == sunday.month:
        label = f"{monday.strftime('%b')} {monday.day} – {sunday.day}"
    else:
        label = f"{monday.strftime('%b')} {monday.day} – {sunday.strftime('%b')} {sunday.day}"
    return key, label


def _initials_for(full_name: str, username: str) -> str:
    parts = [p for p in full_name.strip().split() if p]
    if len(parts) >= 2:
        return f"{parts[0][0]}{parts[1][0]}".upper()
    if parts:
        return parts[0][:2].upper()
    return (username[:2] or "CD").upper()


def _extract_period_xp(doc: Dict[str, Any], period: str, active_week_key: str) -> Tuple[int, int]:
    """Return `(period_xp, period_problems_solved)` for a raw leaderboard document."""
    total_xp = max(0, int(doc.get("xp", 0)))
    total_solved = max(0, int(doc.get("problems_solved", 0)))
    if period == "overall":
        return total_xp, total_solved

    doc_week_key = doc.get("weekly_period_key")
    if doc_week_key and doc_week_key != active_week_key:
        return 0, 0
    weekly_xp = max(0, int(doc.get("weekly_xp", 0)))
    weekly_solved = max(0, int(doc.get("weekly_problems_solved", 0)))
    return weekly_xp, weekly_solved


def _build_ranked_entries(
    raw_docs: List[Dict[str, Any]],
    current_user: Optional[Dict[str, Any]],
    period: str,
    active_week_key: str,
) -> Tuple[List[LeaderboardEntry], UserStandingSummary]:
    """Deterministically rank learners and compute `current_user`'s gap to Top 3."""
    by_user_id: Dict[str, Dict[str, Any]] = {}
    for doc in raw_docs:
        uid = str(doc.get("user_id") or "")
        if not uid:
            continue
        by_user_id[uid] = dict(doc)

    # Ensure the authenticated/active user is always represented on the board
    active_uid = str(current_user["id"]) if current_user and current_user.get("id") else None
    if current_user and active_uid and active_uid not in by_user_id:
        uname = str(current_user.get("username") or "student")
        fname = str(current_user.get("full_name") or uname)
        by_user_id[active_uid] = {
            "user_id": active_uid,
            "username": uname,
            "full_name": fname,
            "avatar_initials": current_user.get("avatar_initials") or _initials_for(fname, uname),
            "level": max(1, int(current_user.get("level", 1))),
            "xp": max(0, int(current_user.get("xp", 0))),
            "weekly_xp": 0,
            "weekly_problems_solved": 0,
            "weekly_period_key": active_week_key,
            "problems_solved": 0,
            "streak_days": max(0, int(current_user.get("streak_days", 1))),
        }

    scored_rows: List[Tuple[int, int, int, str, Dict[str, Any]]] = []
    for doc in by_user_id.values():
        period_xp, period_solved = _extract_period_xp(doc, period, active_week_key)
        streak = max(0, int(doc.get("streak_days", 1)))
        uname = str(doc.get("username") or "learner")
        scored_rows.append((period_xp, period_solved, streak, uname.lower(), doc))

    # Deterministic descending sort: XP -> problems solved -> streak -> username asc
    scored_rows.sort(key=lambda item: (-item[0], -item[1], -item[2], item[3]))

    ranked: List[LeaderboardEntry] = []
    for idx, (period_xp, period_solved, streak, _, doc) in enumerate(scored_rows):
        uname = str(doc.get("username") or "learner")
        fname = str(doc.get("full_name") or uname)
        total_xp = max(0, int(doc.get("xp", 0)))
        doc_week_key = doc.get("weekly_period_key")
        weekly_xp = (
            max(0, int(doc.get("weekly_xp", 0)))
            if (not doc_week_key or doc_week_key == active_week_key)
            else 0
        )
        ranked.append(
            LeaderboardEntry(
                rank=idx + 1,
                user_id=str(doc["user_id"]),
                username=uname,
                full_name=fname,
                avatar_initials=str(doc.get("avatar_initials") or _initials_for(fname, uname)),
                level=max(1, int(doc.get("level", 1))),
                xp=period_xp,
                total_xp=total_xp,
                weekly_xp=weekly_xp,
                problems_solved=period_solved,
                streak_days=streak,
            )
        )

    total_learners = max(1, len(ranked))
    me_entry: Optional[LeaderboardEntry] = None
    if active_uid:
        me_entry = next((e for e in ranked if e.user_id == active_uid), None)
    if me_entry is None and ranked:
        me_entry = ranked[-1]
    if me_entry is None:
        me_entry = LeaderboardEntry(
            rank=1,
            user_id=active_uid or "anonymous",
            username=(current_user or {}).get("username", "student"),
            full_name=(current_user or {}).get("full_name", "Student"),
            avatar_initials=(current_user or {}).get("avatar_initials", "ST"),
            level=1,
            xp=0,
            total_xp=0,
            weekly_xp=0,
            problems_solved=0,
            streak_days=1,
        )

    top_three = ranked[:3]
    in_top_three = me_entry.rank <= 3
    rank_1_xp = top_three[0].xp if len(top_three) >= 1 else me_entry.xp
    rank_3_xp = top_three[2].xp if len(top_three) >= 3 else (top_three[-1].xp if top_three else me_entry.xp)
    rank_4_xp = ranked[3].xp if len(ranked) >= 4 else 0

    xp_behind_top_3 = 0 if in_top_three else max(0, rank_3_xp - me_entry.xp)
    xp_behind_leader = max(0, rank_1_xp - me_entry.xp)
    xp_lead_over_cutoff = max(0, me_entry.xp - rank_4_xp) if (in_top_three and len(ranked) >= 4) else 0
    estimated_challenges = (
        math.ceil(xp_behind_top_3 / TYPICAL_CHALLENGE_XP) if xp_behind_top_3 > 0 else 0
    )
    percentile = max(1, min(100, round((me_entry.rank / total_learners) * 100)))

    vs_top_three: List[LeaderboardComparisonSlot] = []
    for target in top_three:
        gap = target.xp - me_entry.xp
        if target.xp <= 0:
            pct = 100
        else:
            pct = max(0, min(100, round((me_entry.xp / target.xp) * 100)))
        vs_top_three.append(
            LeaderboardComparisonSlot(
                rank=target.rank,
                user_id=target.user_id,
                username=target.username,
                full_name=target.full_name,
                avatar_initials=target.avatar_initials,
                xp=target.xp,
                problems_solved=target.problems_solved,
                xp_gap=gap,
                percent_of_target=pct,
            )
        )

    standing = UserStandingSummary(
        user_id=me_entry.user_id,
        username=me_entry.username,
        full_name=me_entry.full_name,
        avatar_initials=me_entry.avatar_initials,
        rank=me_entry.rank,
        total_learners=total_learners,
        percentile=percentile,
        xp=me_entry.xp,
        level=me_entry.level,
        problems_solved=me_entry.problems_solved,
        streak_days=me_entry.streak_days,
        in_top_three=in_top_three,
        xp_behind_top_3=xp_behind_top_3,
        xp_behind_leader=xp_behind_leader,
        xp_lead_over_cutoff=xp_lead_over_cutoff,
        estimated_challenges_to_top_3=estimated_challenges,
        vs_top_three=vs_top_three,
    )
    return ranked[:25], standing


async def get_leaderboard_summary(
    db: Any,
    current_user: Optional[Dict[str, Any]] = None,
) -> LeaderboardSummaryResponse:
    """Return Overall + Weekly leaderboards, Top-3 comparison for current user, and 4-week history."""
    now = datetime.now(timezone.utc)
    active_week_key, current_range = week_window_info(now, weeks_ago=0)

    raw_entries, past_snapshots = await asyncio.gather(
        ttl_cache.get_or_load(
            "leaderboard:raw_entries",
            lambda: db["leaderboard_entries"].find({}).to_list(length=200),
            ttl_seconds=15.0,
        ),
        ttl_cache.get_or_load(
            "leaderboard:weekly_snapshots",
            lambda: db["weekly_leaderboard_snapshots"]
            .find({})
            .sort("weeks_ago", 1)
            .to_list(length=12),
            ttl_seconds=30.0,
        ),
    )

    overall_entries, overall_me = _build_ranked_entries(
        raw_entries, current_user, period="overall", active_week_key=active_week_key
    )
    weekly_entries, weekly_me = _build_ranked_entries(
        raw_entries, current_user, period="weekly", active_week_key=active_week_key
    )

    overall_board = LeaderboardBoardSnapshot(
        period="overall",
        label="Overall",
        date_range="All-time cohort",
        top_performer=overall_entries[0] if overall_entries else None,
        top_three=overall_entries[:3],
        entries=overall_entries,
        me=overall_me,
    )

    weekly_board = LeaderboardBoardSnapshot(
        period="weekly",
        label="This week",
        date_range=current_range,
        top_performer=weekly_entries[0] if weekly_entries else None,
        top_three=weekly_entries[:3],
        entries=weekly_entries,
        me=weekly_me,
    )

    weekly_history: List[WeeklyChampionRecord] = []
    if weekly_entries:
        weekly_history.append(
            WeeklyChampionRecord(
                week_key=active_week_key,
                week_label="This week",
                date_range=current_range,
                is_current=True,
                top_performer=weekly_entries[0],
                top_three=weekly_entries[:3],
                entries=weekly_entries,
                me=weekly_me,
            )
        )

    for snap in past_snapshots[:3]:
        weeks_ago = int(snap.get("weeks_ago", 1))
        snap_key, computed_range = week_window_info(now, weeks_ago=weeks_ago)
        snap_docs = snap.get("entries") or []
        if not snap_docs:
            continue
        # Historical snapshot entries store that week's XP in `weekly_xp`
        normalized_docs = [
            {
                **entry,
                "weekly_period_key": snap_key,
            }
            for entry in snap_docs
        ]
        snap_entries, snap_me = _build_ranked_entries(
            normalized_docs, current_user, period="weekly", active_week_key=snap_key
        )
        if not snap_entries:
            continue
        week_label = (
            "Last week"
            if weeks_ago == 1
            else f"{weeks_ago} weeks ago"
        )
        weekly_history.append(
            WeeklyChampionRecord(
                week_key=snap_key,
                week_label=week_label,
                date_range=computed_range,
                is_current=False,
                top_performer=snap_entries[0],
                top_three=snap_entries[:3],
                entries=snap_entries,
                me=snap_me,
            )
        )

    return LeaderboardSummaryResponse(
        current_week_key=active_week_key,
        overall=overall_board,
        weekly=weekly_board,
        weekly_history=weekly_history,
    )
