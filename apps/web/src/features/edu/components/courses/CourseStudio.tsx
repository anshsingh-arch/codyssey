import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { courseService } from '../../services/courseService'
import type {
  CourseGenerateRequest,
  CourseNotesUpdatePayload,
  CourseRecord,
} from '../../types/courses'
import { CourseBuilderForm } from './CourseBuilderForm'
import { CourseModuleList } from './CourseModuleList'
import { CourseLessonStudio } from './CourseLessonStudio'
import { DashReveal } from '../DashboardMotion'
import './CourseStudio.css'

export interface CourseStudioProps {
  variant?: 'dashboard' | 'classroom' | undefined
  onBackToOverview?: (() => void) | undefined
  onXpEarned?: (() => void) | undefined
}

export function CourseStudio({
  variant = 'dashboard',
  onBackToOverview,
  onXpEarned,
}: CourseStudioProps) {
  const [courses, setCourses] = useState<CourseRecord[]>([])
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null)
  const [activeModuleIndex, setActiveModuleIndex] = useState<number | null>(null)
  const [showBuilder, setShowBuilder] = useState(true)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [busyModuleId, setBusyModuleId] = useState<string | null>(null)
  const [banner, setBanner] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    courseService
      .listCourses()
      .then(({ courses: list }) => {
        if (cancelled) return
        setCourses(list)
        if (list[0]) {
          setActiveCourseId((prev) => prev ?? list[0]!.id)
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const activeCourse = courses.find((c) => c.id === activeCourseId) ?? courses[0] ?? null

  const flashBanner = (msg: string) => {
    setBanner(msg)
    window.setTimeout(() => {
      setBanner((cur) => (cur === msg ? null : cur))
    }, 3400)
  }

  const updateCourseInList = (updated: CourseRecord) => {
    setCourses((prev) => [updated, ...prev.filter((c) => c.id !== updated.id)])
    setActiveCourseId(updated.id)
  }

  const handleGenerate = async (req: CourseGenerateRequest) => {
    setGenerating(true)
    try {
      const { course } = await courseService.generateCourse(req)
      updateCourseInList(course)
      setActiveModuleIndex(null)
      flashBanner(`Generated "${course.topic}" with ${course.modules.length} AI-ranked YouTube modules.`)
    } finally {
      setGenerating(false)
    }
  }

  const handleReplaceVideo = async (moduleId: string) => {
    if (!activeCourse) return
    setBusyModuleId(moduleId)
    try {
      const updated = await courseService.replaceVideo(activeCourse.id, moduleId)
      updateCourseInList(updated)
      const mod = updated.modules.find((m) => m.id === moduleId)
      if (mod) {
        flashBanner(`Swapped to "${mod.video.title}" (${mod.video.channel} · Rank ${mod.video.heuristic_rank}/100).`)
      }
    } finally {
      setBusyModuleId(null)
    }
  }

  const handleCompleteModule = async (moduleId: string) => {
    if (!activeCourse) return
    setBusyModuleId(moduleId)
    try {
      const res = await courseService.completeModule(activeCourse.id, moduleId)
      updateCourseInList(res.course)
      if (res.xp_awarded > 0) {
        flashBanner(`Lesson marked complete · +${res.xp_awarded} XP credited!`)
        onXpEarned?.()
      } else {
        flashBanner('Lesson marked complete.')
      }
    } finally {
      setBusyModuleId(null)
    }
  }

  const handleSaveProgress = async (moduleId: string, watchedPercent: number) => {
    if (!activeCourse) return
    const updated = await courseService.saveProgress(activeCourse.id, moduleId, watchedPercent)
    updateCourseInList(updated)
  }

  const handleUpdateNotes = async (moduleId: string, payload: CourseNotesUpdatePayload) => {
    if (!activeCourse) return
    const updated = await courseService.updateNotes(activeCourse.id, moduleId, payload)
    updateCourseInList(updated)
  }

  const handleSubmitQuiz = async (moduleId: string, answers: number[]) => {
    if (!activeCourse) {
      throw new Error('No active course')
    }
    const res = await courseService.submitQuiz(activeCourse.id, moduleId, answers)
    updateCourseInList(res.course)
    if (res.xp_awarded > 0) {
      flashBanner(`Understanding Check passed · +${res.xp_awarded} XP credited!`)
      onXpEarned?.()
    }
    return res
  }

  const handleDeleteCourse = async (courseId: string) => {
    await courseService.deleteCourse(courseId)
    setCourses((prev) => {
      const remaining = prev.filter((c) => c.id !== courseId)
      setActiveCourseId(remaining[0]?.id ?? null)
      return remaining
    })
    setActiveModuleIndex(null)
    setShowBuilder(true)
  }

  return (
    <div className={`cs-root cs-variant-${variant}`}>
      {/* Studio Header */}
      <DashReveal as="header" immediate className="cs-header">
        <div className="cs-header-copy">
          <div className="cs-header-title-row">
            <h1 className="cs-header-title">AI Course Studio</h1>
            <span className="cs-mini-pill cs-pill-amber cs-mono">
              <Sparkles size={12} strokeWidth={2.2} />
              <span>YouTube Comments &amp; Ratings Ranked</span>
            </span>
          </div>
          <p className="cs-header-sub">
            Generate a personalised curriculum in your preferred language with AI-vetted YouTube lessons, handwritten study notes, synced transcripts, and concept checks.
          </p>
        </div>

        <div className="cs-header-actions">
          <button
            type="button"
            className="cs-btn-cream cs-btn-compact"
            onClick={() => {
              setActiveModuleIndex(null)
              setShowBuilder((v) => !v)
            }}
          >
            <Plus size={15} strokeWidth={2.2} />
            <span>{showBuilder ? 'Hide Builder' : 'New Course'}</span>
          </button>

          {onBackToOverview && (
            <button
              type="button"
              className="cs-btn-cream cs-btn-compact"
              onClick={onBackToOverview}
            >
              <ArrowLeft size={15} strokeWidth={2} />
              <span>Overview</span>
            </button>
          )}
        </div>
      </DashReveal>

      {banner && (
        <div className="cs-status-banner" role="status">
          <CheckCircle2 size={16} strokeWidth={2.2} />
          <span>{banner}</span>
        </div>
      )}

      {/* Saved Course Library Strip */}
      {courses.length > 0 && activeModuleIndex === null && (
        <div className="cs-library-strip" aria-label="Your saved courses">
          <span className="cs-library-label">
            <BookOpen size={14} strokeWidth={2} />
            <span>My Courses ({courses.length})</span>
          </span>
          <div className="cs-library-pills">
            {courses.map((c) => {
              const isSelected = activeCourse?.id === c.id
              return (
                <div key={c.id} className="cs-library-item" data-active={isSelected}>
                  <button
                    type="button"
                    className="cs-library-pill-btn"
                    onClick={() => {
                      setActiveCourseId(c.id)
                      setActiveModuleIndex(null)
                    }}
                  >
                    <span className="cs-library-topic">{c.topic}</span>
                    <span className="cs-mono cs-library-meta">
                      {c.preferred_language.split('(')[0]?.trim()} · {c.progress_percent}%
                    </span>
                  </button>
                  {courses.length > 1 && (
                    <button
                      type="button"
                      className="cs-library-del-btn"
                      onClick={() => void handleDeleteCourse(c.id)}
                      aria-label={`Delete ${c.topic} course`}
                      title="Delete course"
                    >
                      <Trash2 size={12} strokeWidth={2} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ACTIVE LESSON SPLIT-SCREEN STUDIO */}
      {activeCourse && activeModuleIndex !== null ? (
        <DashReveal immediate>
          <CourseLessonStudio
            key={`${activeCourse.id}-${activeCourse.modules[activeModuleIndex]?.id ?? activeModuleIndex}-${activeCourse.modules[activeModuleIndex]?.video.video_id ?? ''}`}
            course={activeCourse}
            moduleIndex={activeModuleIndex}
            onBackToModules={() => setActiveModuleIndex(null)}
            onSelectModuleIndex={(idx) => setActiveModuleIndex(idx)}
            onCompleteModule={handleCompleteModule}
            onSaveProgress={handleSaveProgress}
            onUpdateNotes={handleUpdateNotes}
            onSubmitQuiz={handleSubmitQuiz}
            onReplaceVideo={handleReplaceVideo}
          />
        </DashReveal>
      ) : (
        <>
          {/* STEP 1: COURSE BUILDER FORM */}
          {showBuilder && (
            <DashReveal delay={0.04} immediate>
              <CourseBuilderForm generating={generating} onGenerate={handleGenerate} />
            </DashReveal>
          )}

          {/* STEP 2: PERSONALISED LEARNING MODULES */}
          {loading && !activeCourse ? (
            <div className="cs-builder-card" role="status">
              <p className="cs-builder-sub">Loading your personalised courses…</p>
            </div>
          ) : (
            activeCourse && (
              <DashReveal delay={0.08} immediate>
                <CourseModuleList
                  course={activeCourse}
                  busyModuleId={busyModuleId}
                  onEnterLesson={(modId) => {
                    const idx = activeCourse.modules.findIndex((m) => m.id === modId)
                    if (idx >= 0) setActiveModuleIndex(idx)
                  }}
                  onCompleteModule={handleCompleteModule}
                  onReplaceVideo={handleReplaceVideo}
                />
              </DashReveal>
            )
          )}
        </>
      )}
    </div>
  )
}
