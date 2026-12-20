export type KnowledgeLevel = 'beginner' | 'intermediate' | 'advanced'
export type NotesDepthMode = 'quick' | 'detailed' | 'exam'

export interface CourseGenerateRequest {
  topic: string
  preferred_language: string
  knowledge_level: KnowledgeLevel
  learning_goal: string
  study_time_minutes: number
}

export interface VideoScoreBreakdown {
  relevance: number
  coverage: number
  clarity: number
  freshness: number
  comment_sentiment: number
  rating_score: number
}

export interface CourseVideoCandidate {
  video_id: string
  title: string
  channel: string
  language: string
  duration_label: string
  duration_seconds: number
  thumbnail_url: string
  watch_url: string
  source_badge: string
  detection_method: string
  heuristic_rank: number
  scores: VideoScoreBreakdown
  summary: string
  viewer_signal: string
  positive_comment_pct: number
  likes_label: string
  comments_analyzed: number
}

export interface NoteBlock {
  id: string
  heading: string
  timestamp_label: string
  timestamp_seconds: number
  body: string
  bullets: string[]
  code_snippet?: string | null | undefined
  callout?: string | null | undefined
}

export interface CourseModuleNotes {
  mode: NotesDepthMode
  title: string
  learning_objective: string
  source_label: string
  sections: NoteBlock[]
  highlighted_ids: string[]
  bookmarked: boolean
  personal_notes: string
}

export interface TranscriptCue {
  id: string
  timestamp_label: string
  timestamp_seconds: number
  speaker: string
  topic_tag: string
  text: string
}

export interface QuizQuestion {
  id: string
  question: string
  options: string[]
  correct_index: number
  explanation: string
}

export interface CourseModule {
  id: string
  index: number
  title: string
  description: string
  objective: string
  estimated_minutes: number
  video: CourseVideoCandidate
  alternatives: CourseVideoCandidate[]
  active_alternative_index: number
  completed: boolean
  watched_percent: number
  notes_by_mode: Record<string, CourseModuleNotes>
  transcript: TranscriptCue[]
  quiz: QuizQuestion[]
  quiz_passed: boolean
  quiz_best_score: number
}

export interface CourseRecord {
  id: string
  user_id: string
  topic: string
  title: string
  subtitle: string
  preferred_language: string
  knowledge_level: KnowledgeLevel
  learning_goal: string
  study_time_minutes: number
  search_strategy: string
  ai_provider: string
  modules: CourseModule[]
  completed_modules: number
  total_modules: number
  progress_percent: number
  created_at: string
  updated_at: string
}

export interface CourseCompleteResponse {
  course: CourseRecord
  xp_awarded: number
  new_xp: number
  new_level: number
}

export interface CourseNotesUpdatePayload {
  mode: NotesDepthMode
  highlighted_ids?: string[] | undefined
  bookmarked?: boolean | undefined
  personal_notes?: string | undefined
  regenerate?: boolean | undefined
}

export interface CourseQuizFeedbackItem {
  question_id: string
  chosen_index: number
  correct_index: number
  is_correct: boolean
  explanation: string
}

export interface CourseQuizSubmitResponse {
  score_percent: number
  correct_count: number
  total_questions: number
  passed: boolean
  xp_awarded: number
  new_xp: number
  new_level: number
  feedback: CourseQuizFeedbackItem[]
  course: CourseRecord
}
