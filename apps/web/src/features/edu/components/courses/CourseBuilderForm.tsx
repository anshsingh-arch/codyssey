import { useState, type FormEvent } from 'react'
import {
  Clock,
  Globe,
  Loader2,
  Search,
  Sparkles,
  Target,
} from 'lucide-react'
import type { CourseGenerateRequest, KnowledgeLevel } from '../../types/courses'

export interface CourseBuilderFormProps {
  generating: boolean
  onGenerate: (req: CourseGenerateRequest) => Promise<void>
}

const LANGUAGE_OPTIONS = [
  {
    value: 'Hindi (Prioritised)',
    hint: 'We search Hindi + English in parallel and keep Hindi primary.',
  },
  {
    value: 'Hinglish (Mixed)',
    hint: 'We prioritise bilingual Hindi-English engineering playlists ranked by comments.',
  },
  {
    value: 'English',
    hint: 'We rank top global English tutorials by viewer ratings, comments, and clarity.',
  },
  {
    value: 'Tamil (Prioritised)',
    hint: 'We search Tamil + English in parallel and keep Tamil tutorials primary.',
  },
  {
    value: 'Telugu (Prioritised)',
    hint: 'We search Telugu + English in parallel and keep Telugu tutorials primary.',
  },
  {
    value: 'Spanish (Prioritised)',
    hint: 'We search Spanish + English in parallel and keep Spanish tutorials primary.',
  },
] as const

const GOAL_OPTIONS = [
  'Understand concepts and implement them',
  'Crack technical interviews with dry runs',
  'Build a production-ready project',
  'Fast exam revision with high-yield notes',
] as const

const TIME_OPTIONS = [
  { minutes: 60, label: '60 mins (Fast Sprint · 3 modules)' },
  { minutes: 120, label: '120 mins (Recommended · 4 modules)' },
  { minutes: 180, label: '180 mins (Deep Mastery · 5 modules)' },
] as const

const QUICK_TOPICS = [
  'Python Decorators',
  'React Hooks',
  'FastAPI Async APIs',
  'Dynamic Programming',
  'SQL Indexing',
  'System Design',
  'Docker & Deployment',
] as const

const LEVELS: Array<{ id: KnowledgeLevel; label: string }> = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
]

export function CourseBuilderForm({ generating, onGenerate }: CourseBuilderFormProps) {
  const [topic, setTopic] = useState('Python Decorators')
  const [preferredLanguage, setPreferredLanguage] = useState<string>(LANGUAGE_OPTIONS[0].value)
  const [knowledgeLevel, setKnowledgeLevel] = useState<KnowledgeLevel>('beginner')
  const [learningGoal, setLearningGoal] = useState<string>(GOAL_OPTIONS[0])
  const [studyTimeMinutes, setStudyTimeMinutes] = useState<number>(120)

  const selectedLangHint =
    LANGUAGE_OPTIONS.find((opt) => opt.value === preferredLanguage)?.hint ??
    LANGUAGE_OPTIONS[0].hint

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!topic.trim() || generating) return
    await onGenerate({
      topic: topic.trim(),
      preferred_language: preferredLanguage,
      knowledge_level: knowledgeLevel,
      learning_goal: learningGoal,
      study_time_minutes: studyTimeMinutes,
    })
  }

  return (
    <form className="cs-builder-card" onSubmit={(e) => void handleSubmit(e)}>
      <div className="cs-builder-head">
        <div>
          <h2 className="cs-builder-title">Design Your Personalised Course</h2>
          <p className="cs-builder-sub">
            AI ranks YouTube tutorials by real viewer comments, ratings, and language priority — then generates handwritten notes &amp; transcripts.
          </p>
        </div>
        <span className="cs-step-hand" aria-hidden="true">Step 1</span>
      </div>

      <div className="cs-dashed-rule" aria-hidden="true" />

      <div className="cs-field">
        <label className="cs-label" htmlFor="cs-topic-input">
          What topic do you want to master?
        </label>
        <div className="cs-search-wrap">
          <Search size={18} strokeWidth={2} className="cs-search-icon" aria-hidden="true" />
          <input
            id="cs-topic-input"
            type="text"
            className="cs-input cs-search-input"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. Python Decorators, React Hooks, SQL Indexing..."
            required
            minLength={2}
            maxLength={140}
          />
        </div>
        <div className="cs-topic-chips" role="group" aria-label="Popular course topics">
          {QUICK_TOPICS.map((preset) => (
            <button
              key={preset}
              type="button"
              className="cs-topic-chip"
              data-active={topic.trim().toLowerCase() === preset.toLowerCase()}
              onClick={() => setTopic(preset)}
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      <div className="cs-grid-2">
        <div className="cs-field">
          <label className="cs-label" htmlFor="cs-lang-select">
            <Globe size={14} strokeWidth={2} />
            <span>Preferred Learning Language</span>
          </label>
          <select
            id="cs-lang-select"
            className="cs-select"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.value}
              </option>
            ))}
          </select>
          <span className="cs-field-hint">{selectedLangHint}</span>
        </div>

        <div className="cs-field">
          <span className="cs-label">Current Knowledge Level</span>
          <div className="cs-level-group" role="radiogroup" aria-label="Current knowledge level">
            {LEVELS.map((lvl) => (
              <button
                key={lvl.id}
                type="button"
                role="radio"
                aria-checked={knowledgeLevel === lvl.id}
                data-active={knowledgeLevel === lvl.id}
                className="cs-level-btn"
                onClick={() => setKnowledgeLevel(lvl.id)}
              >
                {lvl.label}
              </button>
            ))}
          </div>
          <span className="cs-field-hint">
            Controls code depth, notes complexity, and Understanding Check difficulty.
          </span>
        </div>
      </div>

      <div className="cs-grid-2">
        <div className="cs-field">
          <label className="cs-label" htmlFor="cs-goal-select">
            <Target size={14} strokeWidth={2} />
            <span>Learning Goal</span>
          </label>
          <select
            id="cs-goal-select"
            className="cs-select"
            value={learningGoal}
            onChange={(e) => setLearningGoal(e.target.value)}
          >
            {GOAL_OPTIONS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div className="cs-field">
          <label className="cs-label" htmlFor="cs-time-select">
            <Clock size={14} strokeWidth={2} />
            <span>Available Study Time</span>
          </label>
          <select
            id="cs-time-select"
            className="cs-select"
            value={studyTimeMinutes}
            onChange={(e) => setStudyTimeMinutes(Number(e.target.value))}
          >
            {TIME_OPTIONS.map((opt) => (
              <option key={opt.minutes} value={opt.minutes}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="cs-generate-btn"
        disabled={generating || topic.trim().length < 2}
      >
        {generating ? (
          <>
            <Loader2 size={18} strokeWidth={2.2} className="cs-spin" />
            <span>Ranking YouTube comments &amp; building study notes…</span>
          </>
        ) : (
          <>
            <Sparkles size={18} strokeWidth={2.1} />
            <span>Generate My Course</span>
          </>
        )}
      </button>
    </form>
  )
}
