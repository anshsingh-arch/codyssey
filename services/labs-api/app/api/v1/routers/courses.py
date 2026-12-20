from __future__ import annotations

from typing import Any, Dict, List
from fastapi import APIRouter, Depends

from app.db.database import get_db
from app.schemas.course import (
    CourseCompleteResponse,
    CourseGenerateRequest,
    CourseNotesUpdateRequest,
    CourseProgressUpdateRequest,
    CourseQuizSubmitRequest,
    CourseQuizSubmitResponse,
    CourseRecord,
)
from app.services import course_service
from app.services.auth_service import get_current_user_optional

router = APIRouter(prefix="/courses", tags=["Personalised AI Courses"])


@router.get("", response_model=List[CourseRecord])
async def list_user_courses(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.list_courses(db, current_user)


@router.post("/generate", response_model=CourseRecord)
async def create_custom_course(
    payload: CourseGenerateRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.generate_course(db, current_user, payload)


@router.get("/{course_id}", response_model=CourseRecord)
async def fetch_course(
    course_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.get_course(db, current_user, course_id)


@router.post("/{course_id}/modules/{module_id}/replace-video", response_model=CourseRecord)
async def replace_video(
    course_id: str,
    module_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.replace_module_video(db, current_user, course_id, module_id)


@router.post("/{course_id}/modules/{module_id}/complete", response_model=CourseCompleteResponse)
async def mark_module_complete(
    course_id: str,
    module_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.complete_module(db, current_user, course_id, module_id)


@router.patch("/{course_id}/modules/{module_id}/progress", response_model=CourseRecord)
async def save_module_progress(
    course_id: str,
    module_id: str,
    payload: CourseProgressUpdateRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.update_module_progress(db, current_user, course_id, module_id, payload)


@router.patch("/{course_id}/modules/{module_id}/notes", response_model=CourseRecord)
async def save_module_notes(
    course_id: str,
    module_id: str,
    payload: CourseNotesUpdateRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.update_module_notes(db, current_user, course_id, module_id, payload)


@router.post("/{course_id}/modules/{module_id}/quiz", response_model=CourseQuizSubmitResponse)
async def grade_module_quiz(
    course_id: str,
    module_id: str,
    payload: CourseQuizSubmitRequest,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.submit_module_quiz(db, current_user, course_id, module_id, payload)


@router.delete("/{course_id}")
async def remove_course(
    course_id: str,
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await course_service.delete_course(db, current_user, course_id)
