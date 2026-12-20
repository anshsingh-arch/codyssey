from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


KnowledgeLevel = Literal["beginner", "intermediate", "advanced"]
NotesDepthMode = Literal["quick", "detailed", "exam"]


class CourseGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=2, max_length=140)
    preferred_language: str = Field(default="Hindi (Prioritised)", min_length=2, max_length=60)
    knowledge_level: KnowledgeLevel = Field(default="beginner")
    learning_goal: str = Field(
        default="Understand concepts and implement them",
        min_length=3,
        max_length=160,
    )
    study_time_minutes: int = Field(default=120, ge=30, le=360)


class VideoScoreBreakdown(BaseModel):
    relevance: int = Field(..., ge=0, le=100)
    coverage: int = Field(..., ge=0, le=100)
    clarity: int = Field(..., ge=0, le=100)
    freshness: int = Field(..., ge=0, le=100)
    comment_sentiment: int = Field(..., ge=0, le=100)
    rating_score: float = Field(..., ge=1.0, le=5.0)


class CourseVideoCandidate(BaseModel):
    video_id: str
    title: str
    channel: str
    language: str
    duration_label: str
    duration_seconds: int = Field(..., ge=60)
    thumbnail_url: str
    watch_url: str
    source_badge: str
    detection_method: str
    heuristic_rank: int = Field(..., ge=0, le=100)
    scores: VideoScoreBreakdown
    summary: str
    viewer_signal: str
    positive_comment_pct: int = Field(..., ge=0, le=100)
    likes_label: str
    comments_analyzed: int = Field(..., ge=0)


class NoteBlock(BaseModel):
    id: str
    heading: str
    timestamp_label: str
    timestamp_seconds: int = Field(..., ge=0)
    body: str
    bullets: List[str] = Field(default_factory=list)
    code_snippet: Optional[str] = None
    callout: Optional[str] = None


class CourseModuleNotes(BaseModel):
    mode: NotesDepthMode
    title: str
    learning_objective: str
    source_label: str
    sections: List[NoteBlock] = Field(default_factory=list)
    highlighted_ids: List[str] = Field(default_factory=list)
    bookmarked: bool = False
    personal_notes: str = ""


class TranscriptCue(BaseModel):
    id: str
    timestamp_label: str
    timestamp_seconds: int = Field(..., ge=0)
    speaker: str
    topic_tag: str
    text: str


class QuizQuestion(BaseModel):
    id: str
    question: str
    options: List[str]
    correct_index: int = Field(..., ge=0)
    explanation: str


class CourseModule(BaseModel):
    id: str
    index: int
    title: str
    description: str
    objective: str
    estimated_minutes: int
    video: CourseVideoCandidate
    alternatives: List[CourseVideoCandidate] = Field(default_factory=list)
    active_alternative_index: int = 0
    completed: bool = False
    watched_percent: int = Field(default=0, ge=0, le=100)
    notes_by_mode: Dict[str, CourseModuleNotes] = Field(default_factory=dict)
    transcript: List[TranscriptCue] = Field(default_factory=list)
    quiz: List[QuizQuestion] = Field(default_factory=list)
    quiz_passed: bool = False
    quiz_best_score: int = Field(default=0, ge=0, le=100)


class CourseRecord(BaseModel):
    id: str
    user_id: str
    topic: str
    title: str
    subtitle: str
    preferred_language: str
    knowledge_level: KnowledgeLevel
    learning_goal: str
    study_time_minutes: int
    search_strategy: str
    ai_provider: str
    modules: List[CourseModule]
    completed_modules: int = 0
    total_modules: int = 0
    progress_percent: int = 0
    created_at: str
    updated_at: str


class CourseCompleteResponse(BaseModel):
    course: CourseRecord
    xp_awarded: int
    new_xp: int
    new_level: int


class CourseProgressUpdateRequest(BaseModel):
    watched_percent: int = Field(..., ge=0, le=100)


class CourseNotesUpdateRequest(BaseModel):
    mode: NotesDepthMode = "detailed"
    highlighted_ids: Optional[List[str]] = None
    bookmarked: Optional[bool] = None
    personal_notes: Optional[str] = Field(default=None, max_length=4000)
    regenerate: bool = False


class CourseQuizSubmitRequest(BaseModel):
    answers: List[int] = Field(..., min_length=1)


class CourseQuizSubmitResponse(BaseModel):
    score_percent: int
    correct_count: int
    total_questions: int
    passed: bool
    xp_awarded: int
    new_xp: int
    new_level: int
    feedback: List[Dict[str, object]]
    course: CourseRecord
