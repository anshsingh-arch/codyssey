import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Highlighter,
  Pencil,
  Play,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Star,
  Volume2,
  XCircle,
} from 'lucide-react'
import type {
  CourseModule,
  CourseNotesUpdatePayload,
  CourseQuizSubmitResponse,
  CourseRecord,
  NotesDepthMode,
} from '../../types/courses'
import { downloadCourseNotesPdf } from './courseNotesPdf'
import { DashFillingLine } from '../DashboardMotion'

export interface CourseLessonStudioProps {
  course: CourseRecord
  moduleIndex: number
  onBackToModules: () => void
  onSelectModuleIndex: (index: number) => void
  onCompleteModule: (moduleId: string) => Promise<void>
  onSaveProgress: (moduleId: string, watchedPercent: number) => Promise<void>
  onUpdateNotes: (moduleId: string, payload: CourseNotesUpdatePayload) => Promise<void>
  onSubmitQuiz: (moduleId: string, answers: number[]) => Promise<CourseQuizSubmitResponse>
  onReplaceVideo: (moduleId: string) => Promise<void>
}

type StudioTab = 'notes' | 'transcript' | 'quiz'

const DEPTH_OPTIONS: Array<{ id: NotesDepthMode; label: string }> = [
  { id: 'quick', label: 'Quick Notes' },
  { id: 'detailed', label: 'Detailed Notes' },
  { id: 'exam', label: 'Exam Revision' },
]

function formatSeconds(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`
}

export function CourseLessonStudio({
  course,
  moduleIndex,
  onBackToModules,
  onSelectModuleIndex,
  onCompleteModule,
  onSaveProgress,
  onUpdateNotes,
  onSubmitQuiz,
  onReplaceVideo,
}: CourseLessonStudioProps) {
  const mod: CourseModule | undefined = course.modules[moduleIndex]

  const [activeTab, setActiveTab] = useState<StudioTab>('notes')
  const [notesMode, setNotesMode] = useState<NotesDepthMode>('detailed')
  const [seekSeconds, setSeekSeconds] = useState(0)
  const [embedNonce, setEmbedNonce] = useState(0)
  const [autoPlay, setAutoPlay] = useState(false)

  // Notes toolbar states
  const [highlightMode, setHighlightMode] = useState(false)
  const [editingNotes, setEditingNotes] = useState(false)
  const [personalDraft, setPersonalDraft] = useState(() => {
    const initial = mod?.notes_by_mode.detailed ?? (mod ? Object.values(mod.notes_by_mode)[0] : undefined)
    return initial?.personal_notes ?? ''
  })
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null)
  const [regenerating, setRegenerating] = useState(false)
  const [savingNotes, setSavingNotes] = useState(false)

  // Transcript states
  const [transcriptQuery, setTranscriptQuery] = useState('')
  const [activeCueId, setActiveCueId] = useState<string | null>(null)
  const [speakingCueId, setSpeakingCueId] = useState<string | null>(null)

  // Understanding Check states
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({})
  const [quizResult, setQuizResult] = useState<CourseQuizSubmitResponse | null>(null)
  const [submittingQuiz, setSubmittingQuiz] = useState(false)

  const currentNotes = useMemo(() => {
    if (!mod) return null
    return (
      mod.notes_by_mode[notesMode] ??
      mod.notes_by_mode.detailed ??
      Object.values(mod.notes_by_mode)[0] ??
      null
    )
  }, [mod, notesMode])

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  if (!mod || !currentNotes) {
    return null
  }

  const flashNotice = (msg: string) => {
    setCopiedNotice(msg)
    window.setTimeout(() => {
      setCopiedNotice((cur) => (cur === msg ? null : cur))
    }, 2400)
  }

  const jumpToTimestamp = (seconds: number, cueId?: string) => {
    const clean = Math.max(0, Math.floor(seconds))
    setSeekSeconds(clean)
    setAutoPlay(true)
    setEmbedNonce((n) => n + 1)
    if (cueId) setActiveCueId(cueId)
    const estPct = Math.min(100, Math.max(mod.watched_percent, Math.round((clean / Math.max(60, Math.min(mod.video.duration_seconds, 1800))) * 100)))
    if (estPct > mod.watched_percent) {
      void onSaveProgress(mod.id, estPct)
    }
  }

  const toggleHighlightSection = async (sectionId: string) => {
    const current = currentNotes.highlighted_ids
    const next = current.includes(sectionId)
      ? current.filter((id) => id !== sectionId)
      : [...current, sectionId]
    await onUpdateNotes(mod.id, { mode: notesMode, highlighted_ids: next })
  }

  const toggleBookmark = async () => {
    await onUpdateNotes(mod.id, { mode: notesMode, bookmarked: !currentNotes.bookmarked })
    flashNotice(!currentNotes.bookmarked ? 'Bookmarked notes' : 'Removed bookmark')
  }

  const savePersonalNotes = async () => {
    setSavingNotes(true)
    try {
      await onUpdateNotes(mod.id, { mode: notesMode, personal_notes: personalDraft })
      setEditingNotes(false)
      flashNotice('Saved personal margin notes')
    } finally {
      setSavingNotes(false)
    }
  }

  const handleRegenerateNotes = async () => {
    setRegenerating(true)
    try {
      await onUpdateNotes(mod.id, { mode: notesMode, regenerate: true })
      flashNotice(`Refreshed ${notesMode} study notes`)
    } finally {
      setRegenerating(false)
    }
  }

  const handleCopyNotes = async () => {
    const md = [
      `# ${currentNotes.title} (${notesMode.toUpperCase()})`,
      `> Learning Objective: ${currentNotes.learning_objective}`,
      '',
      ...currentNotes.sections.flatMap((s) => [
        `## ${s.heading} [${s.timestamp_label}]`,
        s.body,
        ...s.bullets.map((b) => `- ${b}`),
        ...(s.code_snippet ? ['```', s.code_snippet, '```'] : []),
        ...(s.callout ? [`> ${s.callout}`] : []),
        '',
      ]),
      ...(currentNotes.personal_notes.trim() ? ['## My Margin Notes', currentNotes.personal_notes] : []),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(md)
      flashNotice('Copied notes as Markdown')
    } catch {
      flashNotice('Clipboard unavailable')
    }
  }

  const handleDownloadPdf = () => {
    const file = downloadCourseNotesPdf(course, mod, currentNotes)
    flashNotice(`Saved ${file}`)
  }

  const handleCopyTranscript = async () => {
    const txt = mod.transcript
      .map((c) => `[${c.timestamp_label}] (${c.topic_tag}) ${c.speaker}: ${c.text}`)
      .join('\n')
    try {
      await navigator.clipboard.writeText(txt)
      flashNotice('Copied full transcript')
    } catch {
      flashNotice('Clipboard unavailable')
    }
  }

  const handleDownloadTranscript = () => {
    const txt = [
      `${course.topic} — ${mod.title}`,
      `Video: ${mod.video.title} (${mod.video.channel} · ${mod.video.language})`,
      `URL: ${mod.video.watch_url}`,
      '',
      ...mod.transcript.map((c) => `[${c.timestamp_label}] [${c.topic_tag}] ${c.text}`),
    ].join('\n')
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `Codyssey-Transcript-${mod.index}.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    flashNotice('Downloaded transcript .txt')
  }

  const handleSpeakCue = (cueId: string, text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      flashNotice('Speech synthesis not supported in this browser')
      return
    }
    if (speakingCueId === cueId) {
      window.speechSynthesis.cancel()
      setSpeakingCueId(null)
      return
    }
    window.speechSynthesis.cancel()
    const utter = new SpeechSynthesisUtterance(text)
    utter.rate = 1.0
    utter.onend = () => setSpeakingCueId(null)
    utter.onerror = () => setSpeakingCueId(null)
    setSpeakingCueId(cueId)
    window.speechSynthesis.speak(utter)
  }

  const filteredTranscript = mod.transcript.filter((cue) => {
    const q = transcriptQuery.trim().toLowerCase()
    if (!q) return true
    return (
      cue.text.toLowerCase().includes(q) ||
      cue.topic_tag.toLowerCase().includes(q) ||
      cue.timestamp_label.includes(q)
    )
  })

  const handleQuizGrade = async () => {
    const answers = mod.quiz.map((_, idx) => selectedAnswers[idx] ?? -1)
    setSubmittingQuiz(true)
    try {
      const res = await onSubmitQuiz(mod.id, answers)
      setQuizResult(res)
    } finally {
      setSubmittingQuiz(false)
    }
  }

  const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(mod.video.video_id)}?rel=0&modestbranding=1&start=${seekSeconds}${autoPlay ? '&autoplay=1' : ''}`

  return (
    <section className="cs-lesson-shell" aria-label={`Lesson: ${mod.title}`}>
      <div className="cs-lesson-topbar">
        <button type="button" className="cs-btn-cream cs-btn-compact" onClick={onBackToModules}>
          <ArrowLeft size={15} strokeWidth={2} />
          <span>All Modules</span>
        </button>

        <div className="cs-lesson-crumb">
          <span className="cs-mono">
            Module {mod.index} of {course.modules.length}
          </span>
          <span>·</span>
          <strong>{course.topic}</strong>
        </div>

        <button
          type="button"
          className="cs-btn-cream cs-btn-compact"
          onClick={() => void onReplaceVideo(mod.id)}
          disabled={mod.alternatives.length <= 1}
        >
          <RefreshCw size={14} strokeWidth={2} />
          <span>Swap Video</span>
        </button>
      </div>

      <div className="cs-lesson-split">
        {/* LEFT PANE: Embedded YouTube Player + Playback Progress + Lesson Nav */}
        <div className="cs-lesson-left">
          <div className="cs-player-frame">
            <iframe
              key={`${mod.video.video_id}-${embedNonce}`}
              src={embedUrl}
              title={mod.video.title}
              className="cs-player-iframe"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>

          <div className="cs-player-meta-row">
            <div className="cs-video-badges">
              <span className="cs-mini-pill cs-pill-amber">{mod.video.language}</span>
              <span className="cs-mini-pill cs-pill-lavender cs-mono">{mod.video.duration_label}</span>
              <span className="cs-mini-pill cs-pill-mint cs-mono">
                <Star size={12} fill="currentColor" strokeWidth={2} />
                <span>{mod.video.scores.rating_score.toFixed(1)} · Rank {mod.video.heuristic_rank}</span>
              </span>
            </div>

            <a
              href={mod.video.watch_url}
              target="_blank"
              rel="noreferrer"
              className="cs-btn-cream cs-btn-compact cs-link-btn"
            >
              <ExternalLink size={14} strokeWidth={2} />
              <span>YouTube</span>
            </a>
          </div>

          <div className="cs-player-copy">
            <h3 className="cs-player-title">{mod.title}</h3>
            <p className="cs-player-channel">
              Channel: <strong>{mod.video.channel}</strong> · {mod.video.viewer_signal}
            </p>
          </div>

          <div className="cs-watch-box">
            <div className="cs-watch-head">
              <span className="cs-mono">Playback Position: {formatSeconds(seekSeconds)}</span>
              <span className="cs-mono">{mod.watched_percent}% watched</span>
            </div>
            <div className="cs-progress-track">
              <DashFillingLine
                ratio={mod.watched_percent / 100}
                tone={mod.completed ? 'sage' : 'coral'}
              />
            </div>
            <div className="cs-watch-checkpoints" role="group" aria-label="Update watched progress">
              {[25, 50, 75, 100].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  className="cs-checkpoint-btn cs-mono"
                  data-active={mod.watched_percent >= pct}
                  onClick={() => void onSaveProgress(mod.id, pct)}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div className="cs-lesson-footer-nav">
            <button
              type="button"
              className="cs-btn-cream cs-btn-compact"
              disabled={moduleIndex <= 0}
              onClick={() => onSelectModuleIndex(moduleIndex - 1)}
            >
              <ArrowLeft size={14} strokeWidth={2} />
              <span>Previous</span>
            </button>

            <button
              type="button"
              className="cs-btn-cream cs-btn-compact"
              disabled={moduleIndex >= course.modules.length - 1}
              onClick={() => onSelectModuleIndex(moduleIndex + 1)}
            >
              <span>Next Lesson</span>
              <ArrowRight size={14} strokeWidth={2} />
            </button>

            <button
              type="button"
              className={mod.completed ? 'cs-btn-mint cs-btn-grow' : 'cs-btn-amber cs-btn-grow'}
              onClick={() => void onCompleteModule(mod.id)}
            >
              <CheckCircle2 size={16} strokeWidth={2.2} />
              <span>{mod.completed ? 'Completed (+50 XP earned)' : 'Mark as Completed (+50 XP)'}</span>
            </button>
          </div>
        </div>

        {/* RIGHT PANE: AI Handwritten Notes | Synced Transcript | Understanding Check */}
        <div className="cs-lesson-right">
          <div className="cs-studio-tabs" role="tablist" aria-label="Lesson study tools">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notes'}
              data-active={activeTab === 'notes'}
              className="cs-studio-tab"
              onClick={() => setActiveTab('notes')}
            >
              <BookOpen size={15} strokeWidth={2} />
              <span>AI Notes</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transcript'}
              data-active={activeTab === 'transcript'}
              className="cs-studio-tab"
              onClick={() => setActiveTab('transcript')}
            >
              <FileText size={15} strokeWidth={2} />
              <span>Transcript</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'quiz'}
              data-active={activeTab === 'quiz'}
              className="cs-studio-tab"
              onClick={() => setActiveTab('quiz')}
            >
              <Brain size={15} strokeWidth={2} />
              <span>Understanding Check</span>
            </button>
          </div>

          {copiedNotice && (
            <div className="cs-toast" role="status">
              <Check size={14} strokeWidth={2.4} />
              <span>{copiedNotice}</span>
            </div>
          )}

          {/* TAB 1: HANDWRITTEN STUDY NOTES */}
          {activeTab === 'notes' && (
            <div className="cs-notes-pane">
              <div className="cs-notes-controls">
                <div className="cs-depth-pills" role="group" aria-label="Notes depth">
                  {DEPTH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className="cs-depth-btn"
                      data-active={notesMode === opt.id}
                      onClick={() => {
                        setNotesMode(opt.id)
                        setEditingNotes(false)
                        const nextNotes = mod.notes_by_mode[opt.id]
                        setPersonalDraft(nextNotes?.personal_notes ?? '')
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="cs-tool-row">
                  <button
                    type="button"
                    className="cs-tool-btn"
                    data-active={highlightMode}
                    onClick={() => setHighlightMode((v) => !v)}
                    title="Click any note card below to highlight it"
                  >
                    <Highlighter size={14} strokeWidth={2} />
                    <span>Highlight</span>
                  </button>
                  <button
                    type="button"
                    className="cs-tool-btn"
                    data-active={editingNotes}
                    onClick={() => {
                      setPersonalDraft(currentNotes.personal_notes)
                      setEditingNotes((v) => !v)
                    }}
                  >
                    <Pencil size={14} strokeWidth={2} />
                    <span>Edit</span>
                  </button>
                  <button type="button" className="cs-tool-btn" onClick={() => void handleCopyNotes()}>
                    <Copy size={14} strokeWidth={2} />
                    <span>Copy</span>
                  </button>
                  <button type="button" className="cs-tool-btn" onClick={handleDownloadPdf}>
                    <Download size={14} strokeWidth={2} />
                    <span>PDF</span>
                  </button>
                  <button type="button" className="cs-tool-btn" onClick={() => window.print()}>
                    <Printer size={14} strokeWidth={2} />
                    <span>Print</span>
                  </button>
                  <button
                    type="button"
                    className="cs-tool-btn cs-tool-lavender"
                    disabled={regenerating}
                    onClick={() => void handleRegenerateNotes()}
                  >
                    <RefreshCw size={14} strokeWidth={2} className={regenerating ? 'cs-spin' : ''} />
                    <span>Regenerate</span>
                  </button>
                </div>
              </div>

              {/* Tactile Dotted Notebook Sheet */}
              <div className="cs-notebook" data-highlight-mode={highlightMode}>
                <div className="cs-notebook-top">
                  <span className="cs-mini-pill cs-pill-mint">{currentNotes.source_label}</span>
                  <button
                    type="button"
                    className="cs-bookmark-btn"
                    data-active={currentNotes.bookmarked}
                    onClick={() => void toggleBookmark()}
                    aria-label={currentNotes.bookmarked ? 'Remove bookmark' : 'Bookmark notes'}
                  >
                    <Bookmark
                      size={16}
                      strokeWidth={2}
                      fill={currentNotes.bookmarked ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                <h3 className="cs-hand-title">{currentNotes.title}</h3>

                <div className="cs-objective-sticky">
                  <strong>Learning Objective:</strong> {currentNotes.learning_objective}
                </div>

                {highlightMode && (
                  <p className="cs-highlight-banner">
                    Highlighter active — click any study card below to mark or unmark it.
                  </p>
                )}

                <div className="cs-note-sections">
                  {currentNotes.sections.map((sec) => {
                    const isMarked = currentNotes.highlighted_ids.includes(sec.id)
                    return (
                      <section key={sec.id} className="cs-note-section">
                        <div className="cs-note-sec-head">
                          <h4 className="cs-hand-heading">{sec.heading}</h4>
                          <button
                            type="button"
                            className="cs-ts-jump-btn cs-mono"
                            onClick={() => jumpToTimestamp(sec.timestamp_seconds)}
                            title={`Jump video to ${sec.timestamp_label}`}
                          >
                            <Play size={11} fill="currentColor" strokeWidth={2} />
                            <span>{sec.timestamp_label}</span>
                          </button>
                        </div>

                        <div
                          className="cs-note-card"
                          data-highlighted={isMarked}
                          onClick={() => {
                            if (highlightMode) void toggleHighlightSection(sec.id)
                          }}
                        >
                          <p className="cs-note-body">{sec.body}</p>

                          {sec.bullets.length > 0 && (
                            <ul className="cs-note-bullets">
                              {sec.bullets.map((b, bIdx) => (
                                <li key={`${sec.id}-b-${bIdx}`}>{b}</li>
                              ))}
                            </ul>
                          )}

                          {sec.code_snippet && (
                            <pre className="cs-note-code">
                              <code>{sec.code_snippet}</code>
                            </pre>
                          )}

                          {sec.callout && (
                            <div className="cs-note-callout">
                              <Sparkles size={13} strokeWidth={2.2} />
                              <span>{sec.callout}</span>
                            </div>
                          )}
                        </div>
                      </section>
                    )
                  })}
                </div>

                {(editingNotes || currentNotes.personal_notes.trim().length > 0) && (
                  <div className="cs-margin-notes">
                    <h4 className="cs-hand-heading">My Margin Notes</h4>
                    {editingNotes ? (
                      <div className="cs-margin-editor">
                        <textarea
                          className="cs-margin-textarea"
                          rows={3}
                          value={personalDraft}
                          onChange={(e) => setPersonalDraft(e.target.value)}
                          placeholder="Jot down your own takeaways, formulas, or exam reminders..."
                        />
                        <div className="cs-margin-actions">
                          <button
                            type="button"
                            className="cs-btn-amber cs-btn-compact"
                            disabled={savingNotes}
                            onClick={() => void savePersonalNotes()}
                          >
                            <span>{savingNotes ? 'Saving…' : 'Save Margin Notes'}</span>
                          </button>
                          <button
                            type="button"
                            className="cs-btn-cream cs-btn-compact"
                            onClick={() => {
                              setPersonalDraft(currentNotes.personal_notes)
                              setEditingNotes(false)
                            }}
                          >
                            <span>Cancel</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="cs-margin-saved">{currentNotes.personal_notes}</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: INTERACTIVE SYNCED TRANSCRIPT */}
          {activeTab === 'transcript' && (
            <div className="cs-transcript-pane">
              <div className="cs-transcript-bar">
                <div className="cs-search-wrap cs-transcript-search">
                  <Search size={15} strokeWidth={2} className="cs-search-icon" aria-hidden="true" />
                  <input
                    type="search"
                    className="cs-input cs-search-input cs-input-sm"
                    value={transcriptQuery}
                    onChange={(e) => setTranscriptQuery(e.target.value)}
                    placeholder="Search transcript or topic tag…"
                  />
                </div>
                <button type="button" className="cs-tool-btn" onClick={() => void handleCopyTranscript()}>
                  <Copy size={14} strokeWidth={2} />
                  <span>Copy</span>
                </button>
                <button type="button" className="cs-tool-btn" onClick={handleDownloadTranscript}>
                  <Download size={14} strokeWidth={2} />
                  <span>.txt</span>
                </button>
              </div>

              <div className="cs-transcript-list">
                {filteredTranscript.map((cue) => {
                  const isActive = activeCueId === cue.id || seekSeconds === cue.timestamp_seconds
                  const isSpeaking = speakingCueId === cue.id
                  return (
                    <div
                      key={cue.id}
                      className="cs-cue-row"
                      data-active={isActive}
                    >
                      <button
                        type="button"
                        className="cs-ts-jump-btn cs-mono"
                        onClick={() => jumpToTimestamp(cue.timestamp_seconds, cue.id)}
                      >
                        <Play size={11} fill="currentColor" strokeWidth={2} />
                        <span>{cue.timestamp_label}</span>
                      </button>

                      <div
                        className="cs-cue-body"
                        onClick={() => jumpToTimestamp(cue.timestamp_seconds, cue.id)}
                      >
                        <div className="cs-cue-meta">
                          <span className="cs-cue-tag">{cue.topic_tag}</span>
                          <span className="cs-cue-speaker">{cue.speaker}</span>
                        </div>
                        <p className="cs-cue-text">{cue.text}</p>
                      </div>

                      <button
                        type="button"
                        className="cs-cue-audio-btn"
                        data-active={isSpeaking}
                        onClick={() => handleSpeakCue(cue.id, cue.text)}
                        aria-label={isSpeaking ? 'Stop audio narration' : 'Read transcript cue aloud'}
                        title={isSpeaking ? 'Stop narration' : 'Read aloud'}
                      >
                        {isSpeaking ? <Square size={13} fill="currentColor" /> : <Volume2 size={14} />}
                      </button>
                    </div>
                  )
                })}

                {filteredTranscript.length === 0 && (
                  <p className="cs-empty-text">No transcript lines matched &ldquo;{transcriptQuery}&rdquo;.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: UNDERSTANDING CHECK */}
          {activeTab === 'quiz' && (
            <div className="cs-quiz-pane">
              <div className="cs-quiz-intro">
                <div>
                  <h4 className="cs-quiz-title">Understanding Check</h4>
                  <p className="cs-quiz-sub">
                    Answer {mod.quiz.length} concept questions to lock in recall and earn <strong>+25 XP</strong>.
                  </p>
                </div>
                {mod.quiz_passed && (
                  <span className="cs-mini-pill cs-pill-mint cs-mono">
                    Best: {mod.quiz_best_score}%
                  </span>
                )}
              </div>

              {quizResult && (
                <div className="cs-quiz-result" data-passed={quizResult.passed} role="status">
                  {quizResult.passed ? (
                    <CheckCircle2 size={18} strokeWidth={2.2} />
                  ) : (
                    <XCircle size={18} strokeWidth={2.2} />
                  )}
                  <div>
                    <strong>
                      {quizResult.passed ? 'Concept Check Passed!' : 'Keep Reviewing — Try Again'} (
                      {quizResult.correct_count}/{quizResult.total_questions} · {quizResult.score_percent}%)
                    </strong>
                    {quizResult.xp_awarded > 0 && (
                      <span className="cs-mono"> · +{quizResult.xp_awarded} XP awarded</span>
                    )}
                  </div>
                </div>
              )}

              <div className="cs-quiz-list">
                {mod.quiz.map((q, qIdx) => {
                  const chosen = selectedAnswers[qIdx]
                  const fb = quizResult?.feedback[qIdx]
                  return (
                    <div key={q.id} className="cs-quiz-card">
                      <p className="cs-quiz-q">
                        <span className="cs-mono cs-quiz-num">Q{qIdx + 1}.</span> {q.question}
                      </p>
                      <div className="cs-quiz-options">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = chosen === optIdx
                          const showRight = Boolean(fb && optIdx === fb.correct_index)
                          const showWrong = Boolean(fb && isSelected && !fb.is_correct)
                          return (
                            <button
                              key={`${q.id}-opt-${optIdx}`}
                              type="button"
                              className="cs-quiz-opt"
                              data-selected={isSelected}
                              data-correct={showRight}
                              data-wrong={showWrong}
                              onClick={() =>
                                setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
                              }
                            >
                              <span className="cs-mono cs-quiz-letter">
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span>{opt}</span>
                            </button>
                          )
                        })}
                      </div>
                      {fb && <p className="cs-quiz-explain">{fb.explanation}</p>}
                    </div>
                  )
                })}
              </div>

              <div className="cs-quiz-actions">
                <button
                  type="button"
                  className="cs-btn-amber"
                  disabled={
                    submittingQuiz ||
                    Object.keys(selectedAnswers).length < mod.quiz.length
                  }
                  onClick={() => void handleQuizGrade()}
                >
                  <Brain size={15} strokeWidth={2.1} />
                  <span>{submittingQuiz ? 'Checking…' : 'Submit Answers'}</span>
                </button>
                {quizResult && (
                  <button
                    type="button"
                    className="cs-btn-cream cs-btn-compact"
                    onClick={() => {
                      setSelectedAnswers({})
                      setQuizResult(null)
                    }}
                  >
                    <span>Retry Check</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
