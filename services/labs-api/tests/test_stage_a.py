"""Stage A integration tests: unified learning API, parallel bootstrap, HTTP pool."""
from __future__ import annotations

import sys
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from app.core.http_client import http_pool
from app.learning import router as learning_router_mod
from app.learning.curriculum import EXERCISE
from app.main import app


def test_unified_learning_api_anonymous_flow_and_limits():
    learning_router_mod.requests.clear()
    learner_a = str(uuid4())
    learner_b = str(uuid4())
    with TestClient(app) as client:
        assert client.get("/api/learning/topic").status_code == 200
        # Missing session header rejected
        assert client.get("/api/learning/progress").status_code == 400
        # Payload limit & validation enforced
        assert (
            client.post(
                "/api/learning/run",
                headers={"X-Codyssey-Learner": learner_a},
                content=b"x" * 13_000,
            ).status_code
            == 413
        )
        assert (
            client.post(
                "/api/learning/run",
                headers={"X-Codyssey-Learner": learner_a},
                json={"source": "x" * 4100},
            ).status_code
            == 422
        )

        # Starter code triggers off-by-one + progressive hints isolated per learner
        attempt = client.post(
            "/api/learning/run",
            headers={"X-Codyssey-Learner": learner_a},
            json={"source": EXERCISE["starter"]},
        ).json()
        assert attempt["status"] == "index_error"
        assert attempt["line"] == 4
        assert attempt["hiddenPassed"] is None

        hint_url = f"/api/learning/attempt/{attempt['attemptId']}/hint"
        hints = [
            client.post(hint_url, headers={"X-Codyssey-Learner": learner_a}).json()
            for _ in range(4)
        ]
        assert [h["tier"] for h in hints] == [1, 2, 3, 3]
        assert hints[3]["exhausted"] is True
        assert (
            client.post(hint_url, headers={"X-Codyssey-Learner": learner_b}).status_code
            == 404
        )

        # Complete knowledge checks + submit solution
        for q, val in [("first", 0), ("last", 3), ("empty", 0)]:
            ans = client.post(
                "/api/learning/answer",
                headers={"X-Codyssey-Learner": learner_a},
                json={"question": q, "value": val},
            ).json()
            assert ans["correct"] is True

        fixed = EXERCISE["starter"].replace(" + 1", "")
        res = client.post(
            "/api/learning/run",
            headers={"X-Codyssey-Learner": learner_a},
            json={"source": fixed, "submit": True},
        ).json()
        assert res["hiddenPassed"] is True
        assert res["progress"]["lessonComplete"] is True
        assert (
            client.get(
                "/api/learning/progress", headers={"X-Codyssey-Learner": learner_b}
            ).json()["lessonComplete"]
            is False
        )


def test_unified_learning_api_jwt_identity_awards_xp_once():
    learning_router_mod.requests.clear()
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "username": f"temple_{uuid4().hex[:6]}",
                "email": f"temple_{uuid4().hex[:6]}@codyssey.dev",
                "full_name": "Temple Learner",
                "password": "password123",
            },
        )
        assert reg.status_code == 200
        token = reg.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        for q, val in [("first", 0), ("last", 3), ("empty", 0)]:
            r = client.post(
                "/api/learning/answer", headers=headers, json={"question": q, "value": val}
            )
            assert r.status_code == 200 and r.json()["correct"] is True

        fixed = EXERCISE["starter"].replace(" + 1", "")
        first_submit = client.post(
            "/api/learning/run",
            headers=headers,
            json={"source": fixed, "submit": True},
        )
        assert first_submit.status_code == 200
        assert first_submit.json()["progress"]["lessonComplete"] is True

        # Second submit must be idempotent for XP
        client.post(
            "/api/learning/run",
            headers=headers,
            json={"source": fixed, "submit": True},
        )

        boot = client.get("/api/v1/progress/dashboard/bootstrap", headers=headers)
        assert boot.status_code == 200
        data = boot.json()
        assert data["user"]["xp"] == 100
        assert data["dashboard"]["stats"]["xp"] == 100


def test_dashboard_bootstrap_and_lifespan_http_pool():
    with TestClient(app) as client:
        assert http_pool.is_active is True
        health = client.get("/health")
        assert health.status_code == 200
        hdata = health.json()
        assert hdata["http_pool_active"] is True
        assert hdata["unified_learning_api"] is True

        boot = client.get("/api/v1/progress/dashboard/bootstrap")
        assert boot.status_code == 200
        payload = boot.json()
        assert payload["user"]["email"] == "ansh@codyssey.dev"
        assert payload["dashboard"]["student_name"] == "Ansh Singh"
        assert len(payload["projects"]) == 10
        assert len(payload["leaderboard"]) >= 4
        assert isinstance(payload["achievements"], list)
    assert http_pool.is_active is False
