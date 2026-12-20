from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app


def test_courses_end_to_end_lifecycle():
    with TestClient(app) as client:
        # 1. Generate a personalised course with Hindi prioritised
        gen_resp = client.post(
            "/api/v1/courses/generate",
            json={
                "topic": "Python Decorators",
                "preferred_language": "Hindi (Prioritised)",
                "knowledge_level": "beginner",
                "learning_goal": "Understand concepts and implement them",
                "study_time_minutes": 120,
            },
        )
        assert gen_resp.status_code == 200, gen_resp.text
        course = gen_resp.json()
        assert course["topic"] == "Python Decorators"
        assert course["preferred_language"] == "Hindi (Prioritised)"
        assert len(course["modules"]) == 4

        first_mod = course["modules"][0]
        assert first_mod["video"]["video_id"]
        assert first_mod["video"]["heuristic_rank"] >= 70
        assert first_mod["video"]["viewer_signal"]
        assert len(first_mod["alternatives"]) >= 2
        assert "quick" in first_mod["notes_by_mode"]
        assert "detailed" in first_mod["notes_by_mode"]
        assert "exam" in first_mod["notes_by_mode"]
        assert len(first_mod["transcript"]) >= 5
        assert len(first_mod["quiz"]) == 3

        course_id = course["id"]
        mod_id = first_mod["id"]
        orig_video_id = first_mod["video"]["video_id"]

        # 2. Replace Video cycles to a different ranked YouTube alternative and persists
        rep_resp = client.post(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/replace-video"
        )
        assert rep_resp.status_code == 200
        replaced_course = rep_resp.json()
        assert replaced_course["modules"][0]["video"]["video_id"] != orig_video_id

        # 3. Persist Handwritten Notes highlights, bookmark, and personal margin notes
        notes_resp = client.patch(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/notes",
            json={
                "mode": "detailed",
                "highlighted_ids": ["m0-d1", "m0-d2"],
                "bookmarked": True,
                "personal_notes": "Remember @functools.wraps preserves __name__.",
            },
        )
        assert notes_resp.status_code == 200
        updated_notes = notes_resp.json()["modules"][0]["notes_by_mode"]["detailed"]
        assert updated_notes["highlighted_ids"] == ["m0-d1", "m0-d2"]
        assert updated_notes["bookmarked"] is True
        assert "@functools.wraps" in updated_notes["personal_notes"]

        # 4. Understanding Check grading + server-verified XP idempotency
        correct_answers = [q["correct_index"] for q in first_mod["quiz"]]
        quiz_resp = client.post(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/quiz",
            json={"answers": correct_answers},
        )
        assert quiz_resp.status_code == 200
        quiz_data = quiz_resp.json()
        assert quiz_data["passed"] is True
        assert quiz_data["score_percent"] == 100
        assert quiz_data["xp_awarded"] == 25

        # Re-submitting same quiz does not double-award XP
        quiz_resp_2 = client.post(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/quiz",
            json={"answers": correct_answers},
        )
        assert quiz_resp_2.status_code == 200
        assert quiz_resp_2.json()["xp_awarded"] == 0

        # 5. Mark lesson complete + server-verified +50 XP idempotency
        comp_resp = client.post(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/complete"
        )
        assert comp_resp.status_code == 200
        comp_data = comp_resp.json()
        assert comp_data["xp_awarded"] == 50
        assert comp_data["course"]["completed_modules"] == 1
        assert comp_data["course"]["progress_percent"] == 25

        comp_resp_2 = client.post(
            f"/api/v1/courses/{course_id}/modules/{mod_id}/complete"
        )
        assert comp_resp_2.status_code == 200
        assert comp_resp_2.json()["xp_awarded"] == 0

        # 6. List + Delete course
        list_resp = client.get("/api/v1/courses")
        assert list_resp.status_code == 200
        assert any(c["id"] == course_id for c in list_resp.json())

        del_resp = client.delete(f"/api/v1/courses/{course_id}")
        assert del_resp.status_code == 200
        assert del_resp.json()["status"] == "deleted"

        missing_resp = client.get(f"/api/v1/courses/{course_id}")
        assert missing_resp.status_code == 404
