"""Tests for weekly + overall leaderboard summary, Top-3 gap calculation, and live XP updates."""
from __future__ import annotations

import sys
from pathlib import Path
from uuid import uuid4

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.main import app


def test_leaderboard_summary_returns_weekly_overall_and_top3_gaps():
    with TestClient(app) as client:
        resp = client.get("/api/v1/leaderboard/summary")
        assert resp.status_code == 200
        data = resp.json()

        # Overall top performer vs weekly top performer are both present and distinct in seed
        overall = data["overall"]
        weekly = data["weekly"]
        assert overall["top_performer"]["username"] == "maya_lin"
        assert overall["top_performer"]["xp"] == 1420
        assert len(overall["top_three"]) == 3

        assert weekly["top_performer"]["username"] == "rohan_k"
        assert weekly["top_performer"]["xp"] == 420
        assert len(weekly["top_three"]) == 3

        # Default learner (Ansh Singh) sits #4 in both views with exact positive gap to #3
        assert overall["me"]["username"] == "ansh_dev"
        assert overall["me"]["rank"] == 4
        assert overall["me"]["in_top_three"] is False
        assert overall["me"]["xp_behind_top_3"] == 1060 - 890
        assert overall["me"]["xp_behind_leader"] == 1420 - 890
        assert overall["me"]["estimated_challenges_to_top_3"] == 3
        assert [slot["rank"] for slot in overall["me"]["vs_top_three"]] == [1, 2, 3]
        assert overall["me"]["vs_top_three"][2]["xp_gap"] == 170

        assert weekly["me"]["username"] == "ansh_dev"
        assert weekly["me"]["rank"] == 4
        assert weekly["me"]["in_top_three"] is False
        assert weekly["me"]["xp_behind_top_3"] == 290 - 215
        assert weekly["me"]["xp_behind_leader"] == 420 - 215
        assert weekly["me"]["estimated_challenges_to_top_3"] == 2

        # 4-week history (current week + 3 historical snapshots)
        history = data["weekly_history"]
        assert len(history) == 4
        assert history[0]["is_current"] is True
        assert history[0]["top_performer"]["username"] == "rohan_k"
        assert history[1]["week_label"] == "Last week"
        assert history[1]["top_performer"]["username"] == "maya_lin"
        assert history[2]["top_performer"]["username"] == "liam_k"
        assert history[3]["top_performer"]["username"] == "nadia_o"

        # Bootstrap also includes leaderboard_summary in a single round-trip
        boot = client.get("/api/v1/progress/dashboard/bootstrap")
        assert boot.status_code == 200
        bdata = boot.json()
        assert bdata["leaderboard_summary"]["current_week_key"] == data["current_week_key"]
        assert bdata["leaderboard_summary"]["weekly"]["top_performer"]["username"] == "rohan_k"


def test_new_user_weekly_xp_updates_reduce_gap_to_top_three():
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "username": f"climb_{uuid4().hex[:6]}",
                "email": f"climb_{uuid4().hex[:6]}@codyssey.dev",
                "full_name": "Climber Learner",
                "password": "password123",
            },
        )
        assert reg.status_code == 200
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        before = client.get("/api/v1/leaderboard/summary", headers=headers).json()
        assert before["weekly"]["me"]["xp"] == 0
        assert before["weekly"]["me"]["in_top_three"] is False
        initial_gap = before["weekly"]["me"]["xp_behind_top_3"]
        assert initial_gap == 290

        # Complete a project to earn server-verified XP (+150 XP)
        proj = client.get("/api/v1/projects/responsive-landing-page", headers=headers).json()
        submit = client.post(
            "/api/v1/projects/responsive-landing-page/submit",
            headers=headers,
            json={"files": proj["files"]},
        )
        assert submit.status_code == 200
        xp_awarded = submit.json()["xp_awarded"]
        assert xp_awarded > 0

        after = client.get("/api/v1/leaderboard/summary", headers=headers).json()
        assert after["weekly"]["me"]["xp"] == xp_awarded
        assert after["overall"]["me"]["xp"] == xp_awarded
        assert after["weekly"]["me"]["xp_behind_top_3"] == max(0, initial_gap - xp_awarded)
