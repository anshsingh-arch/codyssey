import {
  ArrowRight,
  Award,
  CheckCircle2,
  MessageSquare,
  Play,
  RefreshCw,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react'
import type { CourseModule, CourseRecord } from '../../types/courses'
import { DashFillingLine } from '../DashboardMotion'

export interface CourseModuleListProps {
  course: CourseRecord
  busyModuleId: string | null
  onEnterLesson: (moduleId: string) => void
  onCompleteModule: (moduleId: string) => Promise<void>
  onReplaceVideo: (moduleId: string) => Promise<void>
}

export function CourseModuleList({
  course,
  busyModuleId,
  onEnterLesson,
  onCompleteModule,
  onReplaceVideo,
}: CourseModuleListProps) {
  return (
    <section className="cs-modules-section" aria-label="Personalised Learning Modules">
      <div className="cs-modules-head">
        <div className="cs-modules-title-group">
          <div className="cs-modules-kicker">
            <Sparkles size={16} strokeWidth={2.1} />
            <h2>Personalised Learning Modules</h2>
          </div>
          <p className="cs-modules-strategy">{course.search_strategy}</p>
        </div>

        <div className="cs-course-progress-pill">
          <div className="cs-course-progress-top">
            <span className="cs-mono">
              {course.completed_modules}/{course.total_modules} modules complete
            </span>
            <strong className="cs-mono">{course.progress_percent}%</strong>
          </div>
          <div className="cs-progress-track">
            <DashFillingLine
              ratio={course.progress_percent / 100}
              tone={course.progress_percent >= 100 ? 'sage' : 'amber'}
            />
          </div>
        </div>
      </div>

      <div className="cs-module-stack">
        {course.modules.map((mod: CourseModule) => {
          const isBusy = busyModuleId === mod.id
          const v = mod.video
          const altCount = mod.alternatives.length
          const altLabel = altCount > 1 ? ` (${mod.active_alternative_index + 1}/${altCount})` : ''

          return (
            <article key={mod.id} className="cs-module-card" data-completed={mod.completed}>
              <div className="cs-module-head">
                <div className="cs-module-copy">
                  <div className="cs-module-num-row">
                    <span className="cs-mono cs-module-index">Module {mod.index}</span>
                    <span className="cs-mono cs-module-mins">~{mod.estimated_minutes} mins</span>
                    {mod.quiz_passed && (
                      <span className="cs-mini-pill cs-pill-mint">
                        Check passed ({mod.quiz_best_score}%)
                      </span>
                    )}
                  </div>
                  <h3 className="cs-module-title">{mod.title}</h3>
                  <p className="cs-module-desc">{mod.description}</p>
                </div>

                <div className="cs-objective-box">
                  <strong>Objective:</strong> {mod.objective}
                </div>
              </div>

              <div className="cs-dashed-rule" aria-hidden="true" />

              <div className="cs-video-card">
                <button
                  type="button"
                  className="cs-thumb-btn"
                  onClick={() => onEnterLesson(mod.id)}
                  aria-label={`Play ${v.title}`}
                >
                  <img
                    src={v.thumbnail_url}
                    alt={v.title}
                    className="cs-thumb-img"
                    loading="lazy"
                  />
                  <span className="cs-thumb-badge">{v.source_badge}</span>
                  <span className="cs-thumb-play" aria-hidden="true">
                    <Play size={18} fill="currentColor" strokeWidth={2} />
                  </span>
                  <span className="cs-mono cs-thumb-dur">{v.duration_label}</span>
                </button>

                <div className="cs-video-info">
                  <div className="cs-video-badges">
                    <span className="cs-mini-pill cs-pill-amber">{v.language}</span>
                    <span className="cs-mini-pill cs-pill-lavender cs-mono">
                      AI Rank: {v.heuristic_rank}/100
                    </span>
                    <span className="cs-mini-pill cs-pill-mint cs-mono">
                      <Star size={12} fill="currentColor" strokeWidth={2} />
                      <span>{v.scores.rating_score.toFixed(1)} · {v.positive_comment_pct}% pos</span>
                    </span>
                  </div>

                  <h4 className="cs-video-title">{v.title}</h4>
                  <p className="cs-video-channel">
                    Channel: <strong>{v.channel}</strong> · {v.likes_label} · {v.comments_analyzed} comments analyzed
                  </p>
                  <p className="cs-video-summary">{v.summary}</p>

                  <div className="cs-score-chips">
                    <span className="cs-score-chip cs-mono">Relevance: {v.scores.relevance}</span>
                    <span className="cs-score-chip cs-mono">Coverage: {v.scores.coverage}</span>
                    <span className="cs-score-chip cs-mono">Clarity: {v.scores.clarity}</span>
                    <span className="cs-score-chip cs-mono">Freshness: {v.scores.freshness}</span>
                    <span className="cs-score-chip cs-mono">
                      <ThumbsUp size={11} strokeWidth={2.2} /> Comments: {v.scores.comment_sentiment}%
                    </span>
                  </div>

                  <div className="cs-viewer-signal">
                    <MessageSquare size={14} strokeWidth={2} aria-hidden="true" />
                    <span>
                      <strong>Viewer Signal:</strong> {v.viewer_signal}
                    </span>
                  </div>
                </div>

                <div className="cs-video-actions">
                  <button
                    type="button"
                    className="cs-btn-amber"
                    onClick={() => onEnterLesson(mod.id)}
                  >
                    <Play size={14} fill="currentColor" strokeWidth={2} />
                    <span>Enter Lesson</span>
                    <ArrowRight size={14} strokeWidth={2.2} />
                  </button>

                  <button
                    type="button"
                    className={mod.completed ? 'cs-btn-mint' : 'cs-btn-cream'}
                    disabled={isBusy}
                    onClick={() => void onCompleteModule(mod.id)}
                  >
                    {mod.completed ? (
                      <>
                        <CheckCircle2 size={15} strokeWidth={2.2} />
                        <span>Completed</span>
                      </>
                    ) : (
                      <>
                        <Award size={15} strokeWidth={2} />
                        <span>Mark Complete</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    className="cs-btn-cream"
                    disabled={isBusy || altCount <= 1}
                    onClick={() => void onReplaceVideo(mod.id)}
                    title="Switch to the next AI-ranked YouTube recommendation"
                  >
                    <RefreshCw size={14} strokeWidth={2} className={isBusy ? 'cs-spin' : ''} />
                    <span>Replace Video{altLabel}</span>
                  </button>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}
