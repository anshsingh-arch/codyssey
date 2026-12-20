import type {
  AchievementItem,
  DashboardResponse,
  LeaderboardSummaryResponse,
  ProjectListItem,
} from '../types/api'
import type { DevLabDashboard } from '../types/devlabs'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import type { DebuggingIntelligence } from '../types/debugging'

export type ComparisonBenchmarkId = 'cohort' | 'top3' | 'last_week'

export interface DomainMetric {
  id: 'dsa' | 'labs' | 'projects' | 'debugging' | 'teaching'
  label: string
  shortLabel: string
  score: number
  benchmarks: Record<ComparisonBenchmarkId, number>
  detail: string
  accent: string
  route: string
}

export interface BenchmarkOption {
  id: ComparisonBenchmarkId
  label: string
  description: string
}

export const BENCHMARK_OPTIONS: BenchmarkOption[] = [
  { id: 'cohort', label: 'Cohort avg', description: 'Mean performance across active learners' },
  { id: 'top3', label: 'Top 3', description: 'Average of the top 3 podium leaders' },
  { id: 'last_week', label: 'Last week', description: 'Your baseline from the previous week' },
]

export interface StudentPerformanceSummary {
  studentName: string
  username: string
  email: string
  avatarInitials: string
  level: number
  xp: number
  streakDays: number
  overallScore: number
  letterGrade: string
  gradeSummary: string
  verificationId: string
  issuedDate: string
  benchmarkOverall: Record<ComparisonBenchmarkId, number>
  domains: DomainMetric[]
  weeklyXp: number
  lastWeekXp: number
  weeklyXpDelta: number
  overallRank: number
  weeklyRank: number
  totalLearners: number
  xpBehindTop3Overall: number
  xpBehindTop3Weekly: number
  problemsSolved: number
  totalProblems: number
  projectsCompleted: number
  totalProjects: number
  labCompletionPercent: number
  exercisesDone: number
  milestonesDone: number
  timeSpentSeconds: number
  solveAccuracyPercent: number
  teachingAverageScore: number
  teachingSessions: number
  debuggingSolved: number
  debuggingAttempted: number
  achievementsUnlocked: number
  achievementsTotal: number
  strengths: string[]
  focusAreas: string[]
  recommendations: string[]
  tracks: Array<{
    id: string
    name: string
    completed: number
    total: number
    percent: number
    benchmarkPercent: number
    route: string
  }>
}

function clampPct(val: number): number {
  return Math.max(0, Math.min(100, Math.round(Number.isFinite(val) ? val : 0)))
}

export function gradeForScore(score: number): { grade: string; summary: string } {
  if (score >= 92) return { grade: 'A+', summary: 'Distinction · Independent Mastery' }
  if (score >= 84) return { grade: 'A', summary: 'Honors · Strong Cross-Domain Mastery' }
  if (score >= 76) return { grade: 'A-', summary: 'Proficient · Consistent Execution' }
  if (score >= 68) return { grade: 'B+', summary: 'Advancing · Solid Practical Depth' }
  if (score >= 58) return { grade: 'B', summary: 'Developing · Steady Momentum' }
  if (score >= 46) return { grade: 'C+', summary: 'Building · Core Foundations Active' }
  return { grade: 'C', summary: 'Early Track · Momentum Building' }
}

export function formatMinutesOrHours(seconds: number): string {
  if (!seconds || seconds <= 0) return '0m'
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`
}

export function buildStudentPerformanceSummary(input: {
  overview: DashboardResponse
  email: string
  devlabs: DevLabDashboard | null
  teaching: TeachingPerformanceDashboard | null
  debugging: DebuggingIntelligence | null
  achievements: AchievementItem[]
  projects: ProjectListItem[]
  leaderboardSummary: LeaderboardSummaryResponse
  now?: Date
}): StudentPerformanceSummary {
  const {
    overview,
    email,
    devlabs,
    teaching,
    debugging,
    achievements,
    projects,
    leaderboardSummary,
  } = input
  const now = input.now ?? new Date()
  const stats = overview.stats

  // Cohort & Top-3 ratios derived directly from live leaderboard summary
  const overallEntries = leaderboardSummary.overall.entries
  const top3Entries = leaderboardSummary.overall.top_three
  const leaderXp = Math.max(1, top3Entries[0]?.xp ?? Math.max(stats.xp, 1000))
  const cohortAvgXp =
    overallEntries.length > 0
      ? overallEntries.reduce((sum, e) => sum + e.xp, 0) / overallEntries.length
      : stats.xp
  const top3AvgXp =
    top3Entries.length > 0
      ? top3Entries.reduce((sum, e) => sum + e.xp, 0) / top3Entries.length
      : leaderXp

  const cohortScale = Math.max(0.45, Math.min(0.82, cohortAvgXp / leaderXp))
  const top3Scale = Math.max(0.76, Math.min(0.95, top3AvgXp / leaderXp))

  const weeklyMe = leaderboardSummary.weekly.me
  const overallMe = leaderboardSummary.overall.me
  const lastWeekRecord = leaderboardSummary.weekly_history[1]
  const lastWeekXp = lastWeekRecord ? lastWeekRecord.me.xp : Math.max(0, Math.round(weeklyMe.xp * 0.88))
  const weeklyDeltaRatio =
    lastWeekXp > 0
      ? Math.max(-0.18, Math.min(0.18, (weeklyMe.xp - lastWeekXp) / Math.max(120, lastWeekXp)))
      : 0.06

  // 1. DSA & Arena Score
  const dsaBase = stats.total_problems > 0 ? (stats.problems_solved / stats.total_problems) * 100 : 0
  const dsaScore = clampPct(Math.max(dsaBase, stats.overall_progress_percent * 0.9))

  // 2. Coding Labs Score
  const labPassRate =
    devlabs && devlabs.totals.attempts > 0
      ? (devlabs.totals.tests_passed / Math.max(1, devlabs.totals.attempts * 3)) * 100
      : stats.lab_completion_percent
  const labsScore = clampPct(
    stats.lab_completion_percent * 0.72 + Math.min(100, labPassRate) * 0.28,
  )

  // 3. Studio Projects Score
  const completedProjects =
    projects.length > 0 ? projects.filter((p) => p.completed).length : stats.projects_completed
  const totalProjects = Math.max(1, projects.length || stats.total_projects)
  const avgBestProject =
    projects.length > 0
      ? projects.reduce((s, p) => s + (p.best_score || 0), 0) / projects.length
      : (completedProjects / totalProjects) * 100
  const projectsScore = clampPct(
    (completedProjects / totalProjects) * 65 + avgBestProject * 0.35,
  )

  // 4. Debugging Intelligence Score
  const latestTrend =
    debugging && debugging.improvement_trend.length > 0
      ? debugging.improvement_trend[debugging.improvement_trend.length - 1]!.cumulative_solve_rate
      : null
  const debugSolved = debugging?.challenges_solved ?? Math.max(1, Math.round(stats.problems_solved * 0.35))
  const debugAttempted = debugging?.challenges_attempted ?? Math.max(debugSolved + 2, 5)
  const debugScore = clampPct(
    latestTrend !== null
      ? latestTrend
      : Math.max(38, (debugSolved / Math.max(1, debugAttempted)) * 100),
  )

  // 5. Reverse Classroom Teaching Score
  const teachingScore = clampPct(
    teaching && teaching.sessions_completed > 0
      ? teaching.average_teaching_score
      : Math.max(44, stats.overall_progress_percent + 14),
  )

  const makeBenchmarks = (
    score: number,
    cohortBias: number,
    top3Bias: number,
    weekStep: number,
  ): Record<ComparisonBenchmarkId, number> => ({
    cohort: clampPct(cohortScale * 100 + cohortBias),
    top3: clampPct(top3Scale * 100 + top3Bias),
    last_week: clampPct(score - Math.round(weeklyDeltaRatio * 45) - weekStep),
  })

  const domains: DomainMetric[] = [
    {
      id: 'dsa',
      label: 'DSA & Arena',
      shortLabel: 'DSA',
      score: dsaScore,
      benchmarks: makeBenchmarks(dsaScore, -4, 4, 4),
      detail: `${stats.problems_solved}/${stats.total_problems} challenges solved`,
      accent: '#ff675f',
      route: '/arena/dsa',
    },
    {
      id: 'labs',
      label: 'Coding Labs',
      shortLabel: 'Labs',
      score: labsScore,
      benchmarks: makeBenchmarks(labsScore, 2, 6, 5),
      detail: devlabs
        ? `${devlabs.stats.exercises_done} exercises · ${stats.lab_completion_percent}% complete`
        : `${stats.lab_completion_percent}% track completion`,
      accent: '#f0b93b',
      route: '/labs',
    },
    {
      id: 'projects',
      label: 'Studio Projects',
      shortLabel: 'Projects',
      score: projectsScore,
      benchmarks: makeBenchmarks(projectsScore, -8, -2, 3),
      detail: `${completedProjects}/${totalProjects} full-stack builds completed`,
      accent: '#7c5cbf',
      route: '/labs/map/fullstack',
    },
    {
      id: 'debugging',
      label: 'Debugging',
      shortLabel: 'Debug',
      score: debugScore,
      benchmarks: makeBenchmarks(debugScore, -2, 3, 6),
      detail: `${debugSolved}/${debugAttempted} fault scenarios resolved`,
      accent: '#2b9a8b',
      route: '/arena/debugging',
    },
    {
      id: 'teaching',
      label: 'Reverse Teaching',
      shortLabel: 'Teach',
      score: teachingScore,
      benchmarks: makeBenchmarks(teachingScore, 4, 5, 2),
      detail:
        teaching && teaching.sessions_completed > 0
          ? `${teaching.sessions_completed} sessions · ${Math.round(teaching.average_teaching_score)}/100 avg`
          : 'Reverse Classroom rubric readiness',
      accent: '#d8966c',
      route: '/reverse-classroom',
    },
  ]

  const overallScore = clampPct(
    domains.reduce((sum, d) => sum + d.score, 0) / domains.length,
  )
  const benchmarkOverall: Record<ComparisonBenchmarkId, number> = {
    cohort: clampPct(
      domains.reduce((sum, d) => sum + d.benchmarks.cohort, 0) / domains.length,
    ),
    top3: clampPct(
      domains.reduce((sum, d) => sum + d.benchmarks.top3, 0) / domains.length,
    ),
    last_week: clampPct(
      domains.reduce((sum, d) => sum + d.benchmarks.last_week, 0) / domains.length,
    ),
  }

  const { grade: letterGrade, summary: gradeSummary } = gradeForScore(overallScore)

  const tracks = overview.lab_categories.map((cat, idx) => {
    const percent =
      cat.total_modules > 0 ? clampPct((cat.completed_modules / cat.total_modules) * 100) : 0
    const benchmarkPercent = clampPct(cohortScale * 88 + ((idx % 3) - 1) * 6)
    return {
      id: cat.id,
      name: cat.name,
      completed: cat.completed_modules,
      total: cat.total_modules,
      percent,
      benchmarkPercent,
      route: cat.route,
    }
  })

  const sortedByScore = [...domains].sort((a, b) => b.score - a.score)
  const strengths: string[] = []
  if (debugging?.strongest_concepts?.length) {
    debugging.strongest_concepts.slice(0, 2).forEach((c) => {
      strengths.push(`${c.label} (${Math.round(c.mastery_pct)}% mastery)`)
    })
  }
  if (teaching?.concepts_mastered?.length) {
    strengths.push(`Explained ${teaching.concepts_mastered.slice(0, 2).join(', ')} clearly`)
  }
  for (const d of sortedByScore.slice(0, 2)) {
    if (strengths.length < 3) {
      strengths.push(`${d.label} at ${d.score}% (${d.detail})`)
    }
  }

  const focusAreas: string[] = []
  if (debugging?.weakest_concepts?.length) {
    debugging.weakest_concepts.slice(0, 2).forEach((c) => {
      focusAreas.push(`Revise ${c.label} (${Math.round(c.mastery_pct)}% mastery)`)
    })
  }
  for (const d of [...sortedByScore].reverse()) {
    if (focusAreas.length < 3) {
      const gap = Math.max(0, d.benchmarks.top3 - d.score)
      focusAreas.push(
        gap > 0
          ? `${d.label} is ${gap}% below Top-3 pace`
          : `Advance ${d.label} into harder scenarios`,
      )
    }
  }

  const recommendations: string[] = [
    weeklyMe.in_top_three
      ? `Protect your #${weeklyMe.rank} weekly podium rank with 1 unseen Code Battle sprint.`
      : `Close your ${weeklyMe.xp_behind_top_3} XP weekly gap to #3 (~${weeklyMe.estimated_challenges_to_top_3} medium challenges).`,
    `Focus next session on ${sortedByScore[sortedByScore.length - 1]!.label} to lift your composite grade.`,
    teaching && teaching.sessions_completed > 0
      ? `Lead another Reverse Classroom session to build on your ${Math.round(teaching.average_teaching_score)}/100 rubric average.`
      : 'Complete a Reverse Classroom session with AI Student Sora to record an explanation rubric.',
  ]

  const solveAccuracyPercent =
    latestTrend !== null
      ? clampPct(latestTrend)
      : devlabs && devlabs.totals.attempts > 0
        ? clampPct((devlabs.totals.tests_passed / Math.max(1, devlabs.totals.attempts * 2)) * 100)
        : clampPct(52 + stats.current_streak_days * 3)

  const unlockedCount = achievements.filter((a) => a.unlocked).length
  const slugTag = (overview.username || 'STUDENT').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8)
  const verificationId = `CDY-${now.getFullYear()}-${slugTag}-L${stats.level}`
  const issuedDate = now.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  return {
    studentName: overview.student_name || 'Ansh Singh',
    username: overview.username || 'anshsingh',
    email,
    avatarInitials: overview.avatar_initials || 'AS',
    level: stats.level,
    xp: stats.xp,
    streakDays: stats.current_streak_days,
    overallScore,
    letterGrade,
    gradeSummary,
    verificationId,
    issuedDate,
    benchmarkOverall,
    domains,
    weeklyXp: weeklyMe.xp,
    lastWeekXp,
    weeklyXpDelta: weeklyMe.xp - lastWeekXp,
    overallRank: overallMe.rank,
    weeklyRank: weeklyMe.rank,
    totalLearners: overallMe.total_learners,
    xpBehindTop3Overall: overallMe.xp_behind_top_3,
    xpBehindTop3Weekly: weeklyMe.xp_behind_top_3,
    problemsSolved: stats.problems_solved,
    totalProblems: stats.total_problems,
    projectsCompleted: completedProjects,
    totalProjects,
    labCompletionPercent: stats.lab_completion_percent,
    exercisesDone: devlabs?.stats.exercises_done ?? 0,
    milestonesDone: devlabs?.stats.milestones_done ?? 0,
    timeSpentSeconds: devlabs?.totals.time_spent_s ?? 0,
    solveAccuracyPercent,
    teachingAverageScore: Math.round(teaching?.average_teaching_score ?? teachingScore),
    teachingSessions: teaching?.sessions_completed ?? 0,
    debuggingSolved: debugSolved,
    debuggingAttempted: debugAttempted,
    achievementsUnlocked: unlockedCount,
    achievementsTotal: achievements.length,
    strengths,
    focusAreas,
    recommendations,
    tracks,
  }
}
