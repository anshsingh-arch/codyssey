import { describe, expect, it } from 'vitest'
import { generateCourseLocally } from '../../src/features/edu/components/courses/courseFallback'
import { buildCourseNotesPdfBytes } from '../../src/features/edu/components/courses/courseNotesPdf'

describe('AI Course Studio fallback & Handwritten Notes PDF', () => {
  it('generates language-prioritised YouTube modules with notes, transcript, and quiz', () => {
    const course = generateCourseLocally({
      topic: 'Python Decorators',
      preferred_language: 'Hindi (Prioritised)',
      knowledge_level: 'beginner',
      learning_goal: 'Understand concepts and implement them',
      study_time_minutes: 120,
    })

    expect(course.modules).toHaveLength(4)
    expect(course.search_strategy).toContain('Hindi')
    const first = course.modules[0]!
    expect(first.video.language).toMatch(/Hindi|Hinglish/i)
    expect(first.video.heuristic_rank).toBeGreaterThanOrEqual(80)
    expect(first.video.viewer_signal.length).toBeGreaterThan(10)
    expect(first.alternatives.length).toBeGreaterThanOrEqual(3)
    expect(first.notes_by_mode.quick?.sections.length).toBeGreaterThanOrEqual(2)
    expect(first.notes_by_mode.detailed?.sections.length).toBeGreaterThanOrEqual(3)
    expect(first.notes_by_mode.exam?.sections.length).toBeGreaterThanOrEqual(3)
    expect(first.transcript.length).toBeGreaterThanOrEqual(5)
    expect(first.quiz).toHaveLength(3)
  })

  it('builds a valid binary PDF 1.4 study notes document', () => {
    const course = generateCourseLocally({
      topic: 'React Hooks',
      preferred_language: 'English',
      knowledge_level: 'intermediate',
      learning_goal: 'Build a production-ready project',
      study_time_minutes: 60,
    })
    const mod = course.modules[0]!
    const notes = mod.notes_by_mode.detailed!
    const bytes = buildCourseNotesPdfBytes(course, mod, notes)
    const text = new TextDecoder('latin1').decode(bytes)

    expect(bytes.byteLength).toBeGreaterThan(2000)
    expect(text.startsWith('%PDF-1.4\n')).toBe(true)
    expect(text).toContain('CODYSSEY STUDY NOTES')
    expect(text).toContain('React Hooks - Study Notes')
    expect(text).toContain('xref')
    expect(text.trim().endsWith('%%EOF')).toBe(true)
  })
})
