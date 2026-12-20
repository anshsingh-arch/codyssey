"""Stage B tests: Astra & Reverse Classroom SSE streaming + Sandbox async job queue."""
from __future__ import annotations

import json
import sys
from pathlib import Path

from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
SANDBOX_ROOT = ROOT.parent / "sandbox"
for p in (str(ROOT), str(SANDBOX_ROOT)):
    if p not in sys.path:
        sys.path.insert(0, p)

from app.core.sse import JsonStringFieldStreamer
from app.debugging import groq_client
from app.main import app


def _parse_sse(raw: str):
    events = []
    for block in raw.strip().split("\n\n"):
        if not block.strip():
            continue
        ev = "message"
        data_lines = []
        for line in block.splitlines():
            if line.startswith("event:"):
                ev = line[6:].strip()
            elif line.startswith("data:"):
                data_lines.append(line[5:].strip())
        if data_lines:
            events.append((ev, json.loads("\n".join(data_lines))))
    return events


def test_json_string_field_streamer_incremental_extract():
    streamer = JsonStringFieldStreamer("student_reply")
    chunks = [
        '{"mood":"curious", "student_',
        'reply": "Wait, why does ',
        '\\nindex 0 come first? \\"Help\\"",',
        ' "question_type": "why"}',
    ]
    emitted = "".join(streamer.feed(c) for c in chunks)
    assert streamer.emitted_any is True
    assert emitted == 'Wait, why does \nindex 0 come first? "Help"'


def test_mentor_chat_sse_stream_and_persistence(monkeypatch):
    monkeypatch.setattr(groq_client, "is_configured", lambda: False)
    with TestClient(app) as client:
        client.delete("/api/v1/mentor/chat")
        resp = client.post(
            "/api/v1/mentor/chat/stream",
            json={"message": "What should I focus on next?"},
        )
        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers["content-type"]

        events = _parse_sse(resp.text)
        names = [e[0] for e in events]
        assert names[0] == "start"
        assert "token" in names
        assert names[-1] == "done"

        streamed_text = "".join(d["delta"] for name, d in events if name == "token")
        done_payload = events[-1][1]
        assert streamed_text == done_payload["mentor_message"]["content"]

        # Verify persisted in mentor_conversations
        hist = client.get("/api/v1/mentor/chat").json()
        assert len(hist["messages"]) == 2
        assert hist["messages"][-1]["content"] == streamed_text


def test_reverse_classroom_sse_stream(monkeypatch):
    monkeypatch.setattr(groq_client, "is_configured", lambda: True)

    async def fake_chat_json(messages, **kwargs):
        return {
            "student_reply": "Hi! Can you explain why binary search needs a sorted array?",
            "mood": "curious",
            "question_type": "initial_concept",
            "current_subtopic": "Binary Search Preconditions",
            "concepts_discussed": ["sorted precondition"],
            "open_doubts": ["why sorted matters"],
            "misconception_identified": None,
            "suggest_conclude": False,
        }

    async def fake_stream_completion(messages, **kwargs):
        raw = json.dumps(
            {
                "student_reply": "Oh! So sorting lets us discard half immediately?",
                "mood": "engaged",
                "question_type": "follow_up",
                "current_subtopic": "Half-space elimination",
                "concepts_discussed": ["sorted precondition", "half elimination"],
                "open_doubts": [],
                "misconception_identified": None,
                "suggest_conclude": False,
            }
        )
        for i in range(0, len(raw), 11):
            yield raw[i : i + 11]

    monkeypatch.setattr(groq_client, "chat_json", fake_chat_json)
    monkeypatch.setattr(groq_client, "stream_chat_completion", fake_stream_completion)

    with TestClient(app) as client:
        created = client.post(
            "/api/v1/reverse-classroom/sessions",
            json={
                "subject": "Data Structures and Algorithms",
                "topic": "Binary Search",
                "difficulty": "beginner",
                "language": "en",
            },
        )
        assert created.status_code == 200
        sid = created.json()["id"]

        resp = client.post(
            f"/api/v1/reverse-classroom/sessions/{sid}/message/stream",
            json={"content": "Because the array is sorted, comparing with mid discards half."},
        )
        assert resp.status_code == 200
        assert "text/event-stream" in resp.headers["content-type"]

        events = _parse_sse(resp.text)
        names = [e[0] for e in events]
        assert "status" in names
        assert "token" in names
        assert names[-1] == "done"

        streamed = "".join(d["delta"] for name, d in events if name == "token")
        done_payload = events[-1][1]
        assert streamed == "Oh! So sorting lets us discard half immediately?"
        assert done_payload["student_message"]["content"] == streamed
        assert done_payload["session"]["session_state"]["turns_completed"] == 1


def test_sandbox_async_queue_and_sse_verdict():
    import importlib

    sandbox_main = importlib.import_module("main")
    with TestClient(sandbox_main.app) as client:
        h = client.get("/health").json()
        assert h["status"] == "ok"
        assert h["queue_backend"] == "memory"

        enq = client.post(
            "/jobs/execute",
            json={
                "language": "python",
                "code": "n = int(input())\nprint(n * 2)",
                "test_cases": [
                    {
                        "id": "tc1",
                        "input": "21\n",
                        "expected_output": "42",
                        "is_sample": True,
                    }
                ],
            },
        )
        assert enq.status_code == 202
        job_id = enq.json()["job_id"]

        stream_resp = client.get(f"/jobs/{job_id}/stream")
        assert stream_resp.status_code == 200
        assert "text/event-stream" in stream_resp.headers["content-type"]

        events = _parse_sse(stream_resp.text)
        assert events[-1][0] == "done"
        final_job = events[-1][1]
        assert final_job["status"] == "completed"
        assert final_job["result"]["verdict"] == "Accepted"
        assert final_job["result"]["passed_count"] == 1

        # Reject invalid job_id format (prevents path traversal / SSRF)
        assert client.get("/jobs/not_a_valid_job").status_code == 422


def test_execution_job_id_validation_rejects_malformed():
    with TestClient(app) as client:
        assert client.get("/api/v1/execution/jobs/bad_id").status_code == 422
        assert client.get("/api/v1/execution/jobs/bad_id/stream").status_code == 422
