import { describe, expect, it } from 'vitest'
import { buildFallbackLeaderboardSummary } from '../../src/features/edu/components/leaderboardData'
import {
  buildStudentPerformanceSummary,
  gradeForScore,
} from '../../src/features/edu/components/performanceMetrics'
import { buildCodysseyReportCardPdf } from '../../src/features/edu/components/reportCardPdf'
import type { AchievementItem, DashboardResponse } from '../../src/features/edu/types/api'

const SAMPLE_OVERVIEW: DashboardResponse = {
  student_name: 'Ansh Singh',
  username: 'ansh_dev',
  avatar_initials: 'AS',
  stats: {
    overall_progress_percent: 58,
    current_streak_days: 9,
    problems_solved: 18,
    total_problems: 40,
    projects_completed: 3,
    total_projects: 6,
    lab_completion_percent: 64,
    xp: 890,
    level: 4,
    next_level_xp: 1000,
  },
  continue_learning: {
    title: 'Sliding Window Trace',
    category: 'Coding Arena',
    subtitle: 'Practice two pointers',
    progress_percent: 60,
    route: '/arena/two-sum',
  },
  recommended_challenges: [],
  recently_attempted: [],
  learning_paths: [],
  lab_categories: [
    {
      id: 'backend',
      slug: 'backend',
      name: 'Backend Labs',
      tagline: 'APIs',
      description: 'FastAPI',
      accent_color: '#ffc96d',
      total_modules: 10,
      completed_modules: 7,
      status: 'active',
      route: '/labs/backend',
    },
  ],
}

const SAMPLE_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'ach-1',
    title: 'First Blood',
    description: 'Solve your first coding challenge.',
    icon: 'trophy',
    xp_bonus: 50,
    unlocked: true,
  },
]

describe('performanceMetrics and reportCardPdf', () => {
  it('computes 5 domain scores, 3 comparison benchmarks, and letter grades deterministically', () => {
    const lb = buildFallbackLeaderboardSummary([], {
      userId: 'usr-1',
      username: 'ansh_dev',
      fullName: 'Ansh Singh',
      xp: 890,
      level: 4,
    })

    const summary = buildStudentPerformanceSummary({
      overview: SAMPLE_OVERVIEW,
      email: 'ansh@codyssey.dev',
      devlabs: null,
      teaching: null,
      debugging: null,
      achievements: SAMPLE_ACHIEVEMENTS,
      projects: [],
      leaderboardSummary: lb,
      now: new Date('2026-12-20T12:00:00Z'),
    })

    expect(summary.domains).toHaveLength(5)
    expect(summary.overallScore).toBeGreaterThan(0)
    expect(summary.overallScore).toBeLessThanOrEqual(100)
    expect(summary.verificationId).toBe('CDY-2026-ANSHDEV-L4')
    expect(summary.benchmarkOverall.top3).toBeGreaterThanOrEqual(summary.benchmarkOverall.cohort)
    expect(gradeForScore(94).grade).toBe('A+')
    expect(gradeForScore(78).grade).toBe('A-')
    expect(gradeForScore(60).grade).toBe('B')
  })

  it('generates a spec-valid binary PDF 1.4 Codyssey Report Card with learner metadata and xref table', () => {
    const lb = buildFallbackLeaderboardSummary([], {
      userId: 'usr-1',
      username: 'ansh_dev',
      fullName: 'Ansh Singh',
      xp: 890,
      level: 4,
    })

    const summary = buildStudentPerformanceSummary({
      overview: SAMPLE_OVERVIEW,
      email: 'ansh@codyssey.dev',
      devlabs: null,
      teaching: null,
      debugging: null,
      achievements: SAMPLE_ACHIEVEMENTS,
      projects: [],
      leaderboardSummary: lb,
      now: new Date('2026-12-20T12:00:00Z'),
    })

    const pdfBytes = buildCodysseyReportCardPdf(summary, SAMPLE_ACHIEVEMENTS, {
      scope: 'full',
      benchmark: 'cohort',
    })
    const decoded = new TextDecoder('latin1').decode(pdfBytes)

    expect(pdfBytes.byteLength).toBeGreaterThan(2500)
    expect(decoded.startsWith('%PDF-1.4\n')).toBe(true)
    expect(decoded).toContain('xref')
    expect(decoded).toContain('startxref')
    expect(decoded.trimEnd().endsWith('%%EOF')).toBe(true)
    expect(decoded).toContain('(CODYSSEY)')
    expect(decoded).toContain('(Ansh Singh)')
    expect(decoded).toContain('(ID: CDY-2026-ANSHDEV-L4)')
    expect(decoded).toContain('(OFFICIAL STUDENT PERFORMANCE REPORT CARD)')
    expect(decoded).toContain('(* First Blood \\(+50 XP\\))')
  })
})
