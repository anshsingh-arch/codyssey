import { apiRequest } from '../apiClient'
import type {
  CourseCompleteResponse,
  CourseGenerateRequest,
  CourseNotesUpdatePayload,
  CourseQuizSubmitResponse,
  CourseRecord,
} from '../types/courses'
import {
  buildNotesForModeLocally,
  buildTranscriptLocally,
  generateCourseLocally,
} from '../components/courses/courseFallback'

const LOCAL_COURSES_KEY = 'codyssey.courses.v1'

function readLocalCourses(): CourseRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_COURSES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? (parsed as CourseRecord[]) : []
  } catch {
    return []
  }
}

function writeLocalCourses(courses: CourseRecord[]): void {
  try {
    localStorage.setItem(LOCAL_COURSES_KEY, JSON.stringify(courses.slice(0, 20)))
  } catch {
    /* ignore storage quota errors */
  }
}

function recomputeLocal(course: CourseRecord): CourseRecord {
  const total = course.modules.length
  const completed = course.modules.filter((m) => m.completed).length
  return {
    ...course,
    total_modules: total,
    completed_modules: completed,
    progress_percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    updated_at: new Date().toISOString(),
  }
}

function upsertLocalCourse(next: CourseRecord): CourseRecord {
  const all = readLocalCourses().filter((c) => c.id !== next.id)
  const updated = [next, ...all]
  writeLocalCourses(updated)
  return next
}

function isLocalCourseId(courseId: string): boolean {
  return courseId.startsWith('local-course-')
}

export const courseService = {
  async listCourses(): Promise<{ courses: CourseRecord[]; offline: boolean }> {
    try {
      const courses = await apiRequest<CourseRecord[]>('/courses')
      writeLocalCourses(courses)
      return { courses, offline: false }
    } catch {
      let local = readLocalCourses()
      if (local.length === 0) {
        const starter = generateCourseLocally({
          topic: 'Python Decorators',
          preferred_language: 'Hindi (Prioritised)',
          knowledge_level: 'beginner',
          learning_goal: 'Understand concepts and implement them',
          study_time_minutes: 120,
        })
        local = [starter]
        writeLocalCourses(local)
      }
      return { courses: local, offline: true }
    }
  },

  async generateCourse(payload: CourseGenerateRequest): Promise<{ course: CourseRecord; offline: boolean }> {
    try {
      const course = await apiRequest<CourseRecord>('/courses/generate', {
        method: 'POST',
        body: JSON.stringify(payload),
      })
      upsertLocalCourse(course)
      return { course, offline: false }
    } catch {
      const created = generateCourseLocally(payload)
      upsertLocalCourse(created)
      return { course: created, offline: true }
    }
  },

  async replaceVideo(courseId: string, moduleId: string): Promise<CourseRecord> {
    if (!isLocalCourseId(courseId)) {
      try {
        const updated = await apiRequest<CourseRecord>(
          `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/replace-video`,
          { method: 'POST' },
        )
        return upsertLocalCourse(updated)
      } catch {
        /* fall back to local store */
      }
    }
    const all = readLocalCourses()
    const target = all.find((c) => c.id === courseId)
    if (!target) throw new Error('Course not found')
    const nextModules = target.modules.map((mod, idx) => {
      if (mod.id !== moduleId || mod.alternatives.length < 2) return mod
      const nextIdx = (mod.active_alternative_index + 1) % mod.alternatives.length
      const nextVideo = mod.alternatives[nextIdx]!
      const refreshedNotes: typeof mod.notes_by_mode = {}
      for (const mode of ['quick', 'detailed', 'exam'] as const) {
        const prev = mod.notes_by_mode[mode]
        const rebuilt = buildNotesForModeLocally(
          target.topic,
          mod.title,
          mod.objective,
          nextVideo,
          mode,
          idx,
          target.knowledge_level,
        )
        refreshedNotes[mode] = prev
          ? {
              ...rebuilt,
              highlighted_ids: prev.highlighted_ids,
              bookmarked: prev.bookmarked,
              personal_notes: prev.personal_notes,
            }
          : rebuilt
      }
      return {
        ...mod,
        active_alternative_index: nextIdx,
        video: nextVideo,
        notes_by_mode: refreshedNotes,
        transcript: buildTranscriptLocally(target.topic, mod.title, mod.objective, nextVideo, idx),
      }
    })
    return upsertLocalCourse(recomputeLocal({ ...target, modules: nextModules }))
  },

  async completeModule(courseId: string, moduleId: string): Promise<CourseCompleteResponse> {
    if (!isLocalCourseId(courseId)) {
      try {
        const res = await apiRequest<CourseCompleteResponse>(
          `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/complete`,
          { method: 'POST' },
        )
        upsertLocalCourse(res.course)
        return res
      } catch {
        /* fall back to local store */
      }
    }
    const all = readLocalCourses()
    const target = all.find((c) => c.id === courseId)
    if (!target) throw new Error('Course not found')
    let xpAwarded = 0
    const nextModules = target.modules.map((mod) => {
      if (mod.id !== moduleId) return mod
      if (!mod.completed) xpAwarded = 50
      return { ...mod, completed: true, watched_percent: 100 }
    })
    const updated = upsertLocalCourse(recomputeLocal({ ...target, modules: nextModules }))
    return { course: updated, xp_awarded: xpAwarded, new_xp: 0, new_level: 1 }
  },

  async saveProgress(courseId: string, moduleId: string, watchedPercent: number): Promise<CourseRecord> {
    if (!isLocalCourseId(courseId)) {
      try {
        const updated = await apiRequest<CourseRecord>(
          `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/progress`,
          {
            method: 'PATCH',
            body: JSON.stringify({ watched_percent: Math.max(0, Math.min(100, Math.round(watchedPercent))) }),
          },
        )
        return upsertLocalCourse(updated)
      } catch {
        /* fall back to local store */
      }
    }
    const all = readLocalCourses()
    const target = all.find((c) => c.id === courseId)
    if (!target) throw new Error('Course not found')
    const nextModules = target.modules.map((mod) =>
      mod.id === moduleId
        ? { ...mod, watched_percent: Math.max(0, Math.min(100, Math.round(watchedPercent))) }
        : mod,
    )
    return upsertLocalCourse(recomputeLocal({ ...target, modules: nextModules }))
  },

  async updateNotes(
    courseId: string,
    moduleId: string,
    payload: CourseNotesUpdatePayload,
  ): Promise<CourseRecord> {
    if (!isLocalCourseId(courseId)) {
      try {
        const updated = await apiRequest<CourseRecord>(
          `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/notes`,
          {
            method: 'PATCH',
            body: JSON.stringify(payload),
          },
        )
        return upsertLocalCourse(updated)
      } catch {
        /* fall back to local store */
      }
    }
    const all = readLocalCourses()
    const target = all.find((c) => c.id === courseId)
    if (!target) throw new Error('Course not found')
    const nextModules = target.modules.map((mod, idx) => {
      if (mod.id !== moduleId) return mod
      const existing =
        mod.notes_by_mode[payload.mode] ??
        buildNotesForModeLocally(
          target.topic,
          mod.title,
          mod.objective,
          mod.video,
          payload.mode,
          idx,
          target.knowledge_level,
        )
      const base = payload.regenerate
        ? {
            ...buildNotesForModeLocally(
              target.topic,
              mod.title,
              mod.objective,
              mod.video,
              payload.mode,
              idx,
              target.knowledge_level,
            ),
            personal_notes: existing.personal_notes,
            bookmarked: existing.bookmarked,
          }
        : existing
      return {
        ...mod,
        notes_by_mode: {
          ...mod.notes_by_mode,
          [payload.mode]: {
            ...base,
            highlighted_ids: payload.highlighted_ids ?? base.highlighted_ids,
            bookmarked: payload.bookmarked ?? base.bookmarked,
            personal_notes: payload.personal_notes ?? base.personal_notes,
          },
        },
      }
    })
    return upsertLocalCourse(recomputeLocal({ ...target, modules: nextModules }))
  },

  async submitQuiz(
    courseId: string,
    moduleId: string,
    answers: number[],
  ): Promise<CourseQuizSubmitResponse> {
    if (!isLocalCourseId(courseId)) {
      try {
        const res = await apiRequest<CourseQuizSubmitResponse>(
          `/courses/${encodeURIComponent(courseId)}/modules/${encodeURIComponent(moduleId)}/quiz`,
          {
            method: 'POST',
            body: JSON.stringify({ answers }),
          },
        )
        upsertLocalCourse(res.course)
        return res
      } catch {
        /* fall back to local store */
      }
    }
    const all = readLocalCourses()
    const target = all.find((c) => c.id === courseId)
    if (!target) throw new Error('Course not found')
    const mod = target.modules.find((m) => m.id === moduleId)
    if (!mod) throw new Error('Module not found')
    let correct = 0
    const feedback = mod.quiz.map((q, idx) => {
      const chosen = answers[idx] ?? -1
      const ok = chosen === q.correct_index
      if (ok) correct += 1
      return {
        question_id: q.id,
        chosen_index: chosen,
        correct_index: q.correct_index,
        is_correct: ok,
        explanation: q.explanation,
      }
    })
    const scorePercent = mod.quiz.length > 0 ? Math.round((correct / mod.quiz.length) * 100) : 0
    const passed = scorePercent >= 66
    const xpAwarded = passed && !mod.quiz_passed ? 25 : 0
    const nextModules = target.modules.map((m) =>
      m.id === moduleId
        ? {
            ...m,
            quiz_passed: m.quiz_passed || passed,
            quiz_best_score: Math.max(m.quiz_best_score, scorePercent),
          }
        : m,
    )
    const updated = upsertLocalCourse(recomputeLocal({ ...target, modules: nextModules }))
    return {
      score_percent: scorePercent,
      correct_count: correct,
      total_questions: mod.quiz.length,
      passed,
      xp_awarded: xpAwarded,
      new_xp: 0,
      new_level: 1,
      feedback,
      course: updated,
    }
  },

  async deleteCourse(courseId: string): Promise<void> {
    if (!isLocalCourseId(courseId)) {
      try {
        await apiRequest(`/courses/${encodeURIComponent(courseId)}`, { method: 'DELETE' })
      } catch {
        /* remove locally even when offline */
      }
    }
    const next = readLocalCourses().filter((c) => c.id !== courseId)
    writeLocalCourses(next)
  },
}
