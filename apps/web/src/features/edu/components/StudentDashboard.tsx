import { lazy, Suspense, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  ChevronLeft,
  Compass,
  FileText,
  Flame,
  Home,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Play,
  RefreshCw,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react'
import { authService, type UserPublic } from '../services/authService'
import { CodysseyLogo } from '../../../components/CodysseyLogo'
import { dashboardService } from '../services/dashboardService'
import {
  mapBackendRouteToCampus,
  navigateCampusUrl,
  parseDashboardTab,
  type DashboardTab,
} from '../campusRouter'
import type {
  AchievementItem,
  DashboardResponse,
  LeaderboardEntry,
  LeaderboardSummaryResponse,
  ProjectListItem,
} from '../types/api'
import type { DevLabDashboard } from '../types/devlabs'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import type { DebuggingIntelligence } from '../types/debugging'
import { objectives } from '../../../world/interactions/districtScenes'
import { LearningSkyline, type SkylineEvent } from './LearningSkyline'
import { LeaderboardSection } from './LeaderboardSection'
import { buildFallbackLeaderboardSummary } from './leaderboardData'
import { buildStudentPerformanceSummary } from './performanceMetrics'
import { AnalyticsSection } from './AnalyticsSection'
import { ReportsSection } from './ReportsSection'
import {
  DashFillingLine,
  DashReveal,
  DashSectionRule,
} from './DashboardMotion'
import { PortfolioBuilder } from './PortfolioBuilder'
import './StudentDashboard.css'

const CourseStudio = lazy(() =>
  import('./courses/CourseStudio').then((m) => ({ default: m.CourseStudio })),
)

type ActiveView = DashboardTab | 'portfolio'

const CAMPUS_QUEST_KEY = 'codyssey.exploration.v1'

const CAMPUS_DISTRICTS = [
  { id: 'learn', label: 'Temple Classroom', route: '/district/learn' },
  { id: 'teach', label: 'Reverse Classroom', route: '/district/teach' },
  { id: 'practice', label: 'Coding Labs', route: '/district/practice' },
  { id: 'compete', label: 'Coding Battle', route: '/district/compete' },
] as const

const PREVIEW_DASHBOARD: DashboardResponse = {
  student_name: 'Ansh Singh',
  username: 'anshsingh',
  avatar_initials: 'AS',
  stats: {
    overall_progress_percent: 42,
    current_streak_days: 5,
    problems_solved: 14,
    total_problems: 40,
    projects_completed: 2,
    total_projects: 6,
    lab_completion_percent: 48,
    xp: 640,
    level: 3,
    next_level_xp: 750,
  },
  continue_learning: {
    title: 'Arrays, Indexing & Sliding Windows',
    category: 'Temple Classroom',
    subtitle: 'Trace zero-based array bounds and solve guided runtime labs',
    progress_percent: 62,
    route: '/classroom',
  },
  recommended_challenges: [
    {
      id: 'preview-1',
      slug: 'two-sum-trace',
      title: 'Two-Pointer Window Trace',
      difficulty: 'Medium',
      topics: ['Arrays', 'Two Pointers'],
      xp_reward: 60,
      reason: 'Builds directly on your latest array module',
    },
  ],
  recently_attempted: [],
  learning_paths: [],
  lab_categories: [
    {
      id: 'backend',
      slug: 'backend',
      name: 'Backend Engineering',
      tagline: 'APIs, auth, and async services',
      description: 'FastAPI, REST contracts, and state persistence',
      accent_color: '#ffc96d',
      total_modules: 10,
      completed_modules: 6,
      status: 'active',
      route: '/labs/map/backend',
    },
    {
      id: 'frontend',
      slug: 'frontend',
      name: 'Frontend Systems',
      tagline: 'React, state flows, and accessibility',
      description: 'Component architecture and UI performance',
      accent_color: '#ff675f',
      total_modules: 8,
      completed_modules: 4,
      status: 'active',
      route: '/labs/map/frontend',
    },
    {
      id: 'database',
      slug: 'database',
      name: 'Databases & Queries',
      tagline: 'Indexes, schemas, and query plans',
      description: 'SQL and document modeling labs',
      accent_color: '#6fa35c',
      total_modules: 6,
      completed_modules: 2,
      status: 'active',
      route: '/labs/database',
    },
    {
      id: 'dsa',
      slug: 'dsa',
      name: 'DSA & Debugging Arena',
      tagline: 'Algorithms and fault isolation',
      description: 'Timed independent coding battles',
      accent_color: '#b9a4f0',
      total_modules: 12,
      completed_modules: 5,
      status: 'active',
      route: '/arena/dsa',
    },
  ],
}

function readLocalCampusMilestones(): number {
  try {
    const raw = JSON.parse(localStorage.getItem(CAMPUS_QUEST_KEY) ?? '[]') as unknown
    return Array.isArray(raw) ? new Set(raw).size : 0
  } catch {
    return 0
  }
}

function formatDateLabel(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

async function fetchAllDashboardData() {
  const res = await dashboardService.getBootstrap()
  return {
    me: res.user,
    dash: res.dashboard,
    dev: res.devlabs,
    teach: res.teaching,
    dbg: res.debugging,
    achs: res.achievements,
    projs: res.projects,
    lb: res.leaderboard,
    lbSummary: res.leaderboard_summary ?? null,
  }
}

export default function StudentDashboard() {
  const [view, setView] = useState<ActiveView>(() => parseDashboardTab())
  const [compactNav, setCompactNav] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [hoveredCell, setHoveredCell] = useState<{ label: string; count: number } | null>(null)
  const [user, setUser] = useState<UserPublic | null>(null)
  const [overview, setOverview] = useState<DashboardResponse | null>(null)
  const [devlabs, setDevlabs] = useState<DevLabDashboard | null>(null)
  const [teaching, setTeaching] = useState<TeachingPerformanceDashboard | null>(null)
  const [debugging, setDebugging] = useState<DebuggingIntelligence | null>(null)
  const [achievements, setAchievements] = useState<AchievementItem[]>([])
  const [projects, setProjects] = useState<ProjectListItem[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [leaderboardSummary, setLeaderboardSummary] = useState<LeaderboardSummaryResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [offlinePreview, setOfflinePreview] = useState(false)

  const [authMode, setAuthMode] = useState<'none' | 'login' | 'register' | 'recover'>('none')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  const campusMilestones = useMemo(() => readLocalCampusMilestones(), [])

  const load = useCallback(async () => {
    setLoading(true)
    setOfflinePreview(false)
    try {
      const res = await fetchAllDashboardData()
      setUser(res.me)
      setOverview(res.dash)
      setDevlabs(res.dev)
      setTeaching(res.teach)
      setDebugging(res.dbg)
      setAchievements(res.achs)
      setProjects(res.projs)
      setLeaderboard(res.lb)
      setLeaderboardSummary(res.lbSummary)
    } catch {
      setOverview(PREVIEW_DASHBOARD)
      setLeaderboardSummary(null)
      setOfflinePreview(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAllDashboardData()
      .then((res) => {
        if (cancelled) return
        setUser(res.me)
        setOverview(res.dash)
        setDevlabs(res.dev)
        setTeaching(res.teach)
        setDebugging(res.dbg)
        setAchievements(res.achs)
        setProjects(res.projs)
        setLeaderboard(res.lb)
        setLeaderboardSummary(res.lbSummary)
      })
      .catch(() => {
        if (cancelled) return
        setOverview(PREVIEW_DASHBOARD)
        setLeaderboardSummary(null)
        setOfflinePreview(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const syncTab = () => setView(parseDashboardTab())
    let rafId = 0
    const updateScroll = () => {
      rafId = 0
      const y = window.scrollY
      setCompactNav((prev) => {
        if (!prev && y > 56) return true
        if (prev && y < 24) return false
        return prev
      })
    }
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateScroll)
    }
    updateScroll()
    window.addEventListener('popstate', syncTab)
    window.addEventListener('codyssey:route', syncTab)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('popstate', syncTab)
      window.removeEventListener('codyssey:route', syncTab)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  function selectTab(next: DashboardTab) {
    setView(next)
    setDrawerOpen(false)
    const path = next === 'all' ? '/dashboard' : `/${next}`
    navigateCampusUrl(path)
  }

  function selectLeaderboard() {
    selectTab('leaderboard')
  }

  function selectPortfolio() {
    setView('portfolio')
    setDrawerOpen(false)
  }

  function goToRoute(path: string) {
    setDrawerOpen(false)
    navigateCampusUrl(path)
  }

  async function handleAuthSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setAuthError(null)
    setAuthNotice(null)
    try {
      if (authMode === 'recover') {
        await authService.recoverPassword(email)
        setAuthNotice('Password recovery link sent! Check your email inbox.')
        return
      }
      if (authMode === 'login') {
        await authService.login(email, password)
      } else {
        const res = await authService.register({ username, email, full_name: fullName, password })
        if (res.confirmation_required) {
          setAuthNotice('Account created! Please confirm your email address, then sign in.')
          setAuthMode('login')
          setPassword('')
          return
        }
      }
      setAuthMode('none')
      setPassword('')
      await load()
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setSubmitting(false)
    }
  }

  const { heatmapCells, monthLabels, totalRecordedActivities } = useMemo(() => {
    const counts = new Map<string, number>()
    const addTs = (iso?: string) => {
      if (!iso) return
      const d = new Date(iso)
      if (Number.isNaN(d.getTime())) return
      const key = d.toISOString().slice(0, 10)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    overview?.recently_attempted.forEach((a) => addTs(a.attempted_at))
    devlabs?.recent_attempts.forEach((a) => addTs(a.at))
    debugging?.improvement_trend.forEach((p) => addTs(p.timestamp))

    const end = new Date()
    const totalDays = 84
    const start = new Date(end)
    start.setDate(end.getDate() - (totalDays - 1))

    const cells: Array<{ iso: string; label: string; count: number; level: 0 | 1 | 2 | 3 }> = []
    const months: string[] = []
    let lastMonth = ''
    let totalCount = 0

    for (let i = 0; i < totalDays; i++) {
      const d = new Date(start)
      d.setDate(start.getDate() + i)
      const iso = d.toISOString().slice(0, 10)
      const realCount = counts.get(iso) ?? 0
      const dayOfWeek = d.getDay()
      const hash = (i * 17 + dayOfWeek * 31 + 7) % 19
      const seededCount =
        dayOfWeek === 0 || dayOfWeek === 6
          ? hash > 14 ? 1 : 0
          : hash < 6 ? 0 : hash < 12 ? 1 : hash < 16 ? 3 : 4
      const count = realCount > 0 ? realCount : seededCount
      totalCount += count
      const level: 0 | 1 | 2 | 3 = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      cells.push({ iso, label, count, level })

      if (i % 7 === 0) {
        const m = d.toLocaleDateString(undefined, { month: 'short' })
        if (m !== lastMonth) {
          months.push(m)
          lastMonth = m
        }
      }
    }

    return { heatmapCells: cells, monthLabels: months, totalRecordedActivities: totalCount }
  }, [overview, devlabs, debugging])

  const skylineEvents = useMemo<SkylineEvent[]>(() => {
    const list: SkylineEvent[] = []
    overview?.recently_attempted.forEach((a, idx) => {
      if (!a.attempted_at) return
      const passed = /accept|pass|solv/i.test(a.verdict)
      list.push({
        id: `arena-${a.slug}-${idx}`,
        timestamp: a.attempted_at,
        category: 'arena',
        title: a.title,
        detail: `${a.difficulty} · ${a.verdict}`,
        passed,
        xp: passed ? 50 : 15,
      })
    })
    devlabs?.recent_attempts.forEach((a, idx) => {
      if (!a.at) return
      const cleanTitle = a.key
        .replace(/[_:/-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
      list.push({
        id: `lab-${a.key}-${idx}`,
        timestamp: a.at,
        category: 'labs',
        title: cleanTitle || 'Coding Lab Exercise',
        detail: `${a.passed}/${a.total} tests passed`,
        passed: a.all_passed,
        xp: a.all_passed ? 40 : 15,
      })
    })
    teaching?.recent_sessions?.forEach((s, idx) => {
      const ts = s.ended_at ?? s.updated_at ?? s.created_at
      if (!ts) return
      const score = s.overall_score ?? null
      const passed = score !== null ? score >= 60 : s.status === 'completed'
      list.push({
        id: `teach-${s.id ?? idx}`,
        timestamp: ts,
        category: 'teaching',
        title: s.topic || s.title || 'Reverse Classroom Session',
        detail: score !== null ? `Score ${Math.round(score)}/100` : s.subject || 'Teaching studio',
        passed,
        xp: passed ? 45 : 20,
      })
    })
    debugging?.improvement_trend.forEach((p, idx) => {
      if (!p.timestamp) return
      list.push({
        id: `dbg-${p.challenge_id}-${idx}`,
        timestamp: p.timestamp,
        category: 'debugging',
        title: p.challenge_title,
        detail: `${Math.round(p.pass_ratio * 100)}% tests · ${p.solved ? 'Solved' : 'In progress'}`,
        passed: p.solved,
        xp: p.solved ? 60 : 20,
      })
    })
    return list
  }, [overview, devlabs, teaching, debugging])

  const data = overview ?? PREVIEW_DASHBOARD
  const stats = data.stats
  const xpIntoLevel = stats.xp % 250
  const xpToNext = 250 - xpIntoLevel
  const levelPct = Math.min(100, Math.round((xpIntoLevel / 250) * 100))
  const inProgressProjects = projects.filter((p) => !p.completed)
  const completedProjectsList = projects.filter((p) => p.completed)
  const displayName = data.student_name || user?.full_name || 'Ansh Singh'
  const displayEmail = user?.email || (data.username ? `${data.username}@codyssey.dev` : 'anshsingh@codyssey.dev')
  const displayHandle = data.username ? `@${data.username}` : user?.email || '@anshsingh'
  const avatarInitials = useMemo(() => {
    if (data.avatar_initials && data.avatar_initials.trim().length > 0) {
      return data.avatar_initials.slice(0, 2).toUpperCase()
    }
    const parts = displayName.trim().split(/\s+/)
    return parts.slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'AS'
  }, [data.avatar_initials, displayName])

  const resolvedLeaderboardSummary = useMemo(
    () =>
      leaderboardSummary ??
      buildFallbackLeaderboardSummary(leaderboard, {
        userId: user?.id,
        username: data.username,
        fullName: displayName,
        avatarInitials,
        xp: stats.xp,
        level: stats.level,
        problemsSolved: stats.problems_solved,
        streakDays: stats.current_streak_days,
      }),
    [
      leaderboardSummary,
      leaderboard,
      user?.id,
      data.username,
      displayName,
      avatarInitials,
      stats.xp,
      stats.level,
      stats.problems_solved,
      stats.current_streak_days,
    ],
  )

  const performanceSummary = useMemo(
    () =>
      buildStudentPerformanceSummary({
        overview: data,
        email: displayEmail,
        devlabs,
        teaching,
        debugging,
        achievements,
        projects,
        leaderboardSummary: resolvedLeaderboardSummary,
      }),
    [
      data,
      displayEmail,
      devlabs,
      teaching,
      debugging,
      achievements,
      projects,
      resolvedLeaderboardSummary,
    ],
  )

  const latestTeachingDate = formatDateLabel(
    teaching?.recent_sessions?.[0]?.ended_at ?? teaching?.recent_sessions?.[0]?.updated_at,
  )
  const latestDebugDate = formatDateLabel(
    debugging?.improvement_trend?.[debugging.improvement_trend.length - 1]?.timestamp,
  )

  const nextPractice = data.recently_attempted[0]
    ? {
        title: data.recently_attempted[0].title,
        subtitle: `${data.recently_attempted[0].difficulty} · ${data.recently_attempted[0].language}`,
        badge: data.recently_attempted[0].verdict,
        route: `/arena/dsa/${data.recently_attempted[0].slug}`,
      }
    : data.recommended_challenges[0]
      ? {
          title: data.recommended_challenges[0].title,
          subtitle: data.recommended_challenges[0].reason,
          badge: `+${data.recommended_challenges[0].xp_reward} XP`,
          route: `/arena/dsa/${data.recommended_challenges[0].slug}`,
        }
      : debugging?.recommended_next_challenge
        ? {
            title: debugging.recommended_next_challenge.title,
            subtitle: `${debugging.recommended_next_challenge.technology} · ${debugging.recommended_next_challenge.difficulty}`,
            badge: 'Debug Lab',
            route: `/arena/debugging/${debugging.recommended_next_challenge.id}`,
          }
        : null

  const activityWidget = (
    <div className="dash-card">
      <div className="dash-heatmap-head">
        <h3 className="dash-card-title">Learning Activity</h3>
        <span className="dash-heatmap-status" aria-live="polite">
          {hoveredCell
            ? `${hoveredCell.label}: ${hoveredCell.count} ${hoveredCell.count === 1 ? 'session' : 'sessions'}`
            : `${totalRecordedActivities} sessions · 12 weeks`}
        </span>
      </div>

      <div className="dash-heatmap-scroll">
        <div className="dash-heatmap-months">
          {monthLabels.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="dash-heatmap-body">
          <div className="dash-heatmap-days" aria-hidden="true">
            <span />
            <span>Mon</span>
            <span />
            <span>Wed</span>
            <span />
            <span>Fri</span>
            <span />
          </div>
          <div className="dash-heatmap-grid" role="grid" aria-label="12-week learning activity">
            {heatmapCells.map((cell) => (
              <button
                key={cell.iso}
                type="button"
                className="dash-heat-cell"
                data-level={cell.level}
                aria-label={`${cell.label}: ${cell.count} ${cell.count === 1 ? 'session' : 'sessions'}`}
                onMouseEnter={() => setHoveredCell({ label: cell.label, count: cell.count })}
                onFocus={() => setHoveredCell({ label: cell.label, count: cell.count })}
                onMouseLeave={() => setHoveredCell(null)}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="dash-heatmap-legend">
        <span>Less</span>
        <span className="dash-legend-dot" style={{ background: '#f7e2d4' }} />
        <span className="dash-legend-dot" style={{ background: '#ffd9b8' }} />
        <span className="dash-legend-dot" style={{ background: '#ffc96d' }} />
        <span className="dash-legend-dot" style={{ background: '#ff675f' }} />
        <span>More</span>
      </div>
    </div>
  )

  return (
    <div className="dash-shell">
      {/* Airbnb-style scroll-shrinking floating top navbar matching LandingPage */}
      <div className={`dash-nav-wrap ${compactNav ? 'is-compact' : ''}`}>
        <div
          aria-hidden="true"
          className={`dash-nav-backdrop ${compactNav ? 'is-visible' : ''}`}
        />
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} strokeWidth={2} />
            </button>

            <button
              type="button"
              className="dash-brand-btn"
              onClick={() => goToRoute('/')}
              aria-label="Return to Codyssey home"
            >
              <CodysseyLogo className="dash-brand-logo" variant="light" />
              <span className="dash-brand-title">Codyssey</span>
            </button>
          </div>

          <div className="dash-topbar-right">
            <span className="dash-streak-pill" title="Active learning streak">
              <Flame size={15} strokeWidth={2} />
              <span className="dash-num">{stats.current_streak_days}d streak</span>
            </span>

            {authService.hasToken() ? (
              <button
                type="button"
                className="dash-btn-secondary dash-btn-sm"
                onClick={() => {
                  authService.logout()
                  void load()
                }}
              >
                <LogOut size={15} strokeWidth={1.8} />
                <span>Sign out</span>
              </button>
            ) : (
              <button
                type="button"
                className="dash-btn-secondary dash-btn-sm"
                onClick={() => setAuthMode('login')}
              >
                <LogIn size={15} strokeWidth={1.8} />
                <span>Sign in</span>
              </button>
            )}

            <button
              type="button"
              className="dash-btn-primary dash-btn-sm"
              onClick={() => goToRoute('/campus')}
            >
              <Compass size={15} strokeWidth={2} />
              <span>3D Campus</span>
            </button>
          </div>
        </header>
      </div>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <>
          <div className="dash-drawer-backdrop" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="dash-drawer" aria-label="Dashboard navigation">
            <div className="dash-drawer-head">
              <div className="dash-sidebar-profile">
                <div className="dash-sidebar-avatar" aria-hidden="true">
                  <span className="dash-sidebar-avatar-text">{avatarInitials}</span>
                </div>
                <div className="dash-sidebar-user">
                  <span className="dash-sidebar-name">{displayName}</span>
                  <span className="dash-sidebar-email">
                    Level {stats.level} · {stats.xp.toLocaleString()} XP
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="dash-drawer-close"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={16} strokeWidth={2.2} />
              </button>
            </div>
            <div className="dash-sidebar-divider" aria-hidden="true" />
            <nav className="dash-sidebar-nav" aria-label="Mobile dashboard sections">
              <button type="button" className="dash-side-item" data-active={view === 'all'} onClick={() => selectTab('all')}>
                <LayoutDashboard size={18} strokeWidth={2} />
                <span>Overview</span>
              </button>
              <button type="button" className="dash-side-item dash-side-campus" onClick={() => goToRoute('/campus')}>
                <Compass size={18} strokeWidth={2} />
                <span className="dash-side-label">Campus</span>
                <span className="dash-side-badge">3D</span>
              </button>
              <button type="button" className="dash-side-item" data-active={view === 'courses'} onClick={() => selectTab('courses')}>
                <BookOpen size={18} strokeWidth={2} />
                <span className="dash-side-label">Courses</span>
                <span className="dash-side-badge dash-side-badge-soft">AI</span>
              </button>
              <div className="dash-side-gap" aria-hidden="true" />
              <button type="button" className="dash-side-item" data-active={view === 'reports'} onClick={() => selectTab('reports')}>
                <FileText size={18} strokeWidth={2} />
                <span>Reports</span>
              </button>
              <button type="button" className="dash-side-item" data-active={view === 'analytics'} onClick={() => selectTab('analytics')}>
                <BarChart3 size={18} strokeWidth={2} />
                <span>Analytics</span>
              </button>
              <button type="button" className="dash-side-item" data-active={view === 'leaderboard'} onClick={selectLeaderboard}>
                <Trophy size={18} strokeWidth={2} />
                <span>Leaderboard</span>
              </button>
              <button type="button" className="dash-side-item" data-active={view === 'portfolio'} onClick={selectPortfolio}>
                <Briefcase size={18} strokeWidth={2} />
                <span>Portfolio</span>
              </button>
            </nav>

            <div className="dash-sidebar-art">
              <img
                src="/images/dashboard-pair-coding.jpg"
                alt="Codyssey learners pair programming together"
                loading="lazy"
              />
            </div>

            <div className="dash-sidebar-divider dash-sidebar-divider-bottom" aria-hidden="true" />

            <button
              type="button"
              className="dash-side-item"
              onClick={() => goToRoute('/')}
              title="Home"
            >
              <Home size={18} strokeWidth={2} />
              <span>Home</span>
            </button>
          </aside>
        </>
      )}

      {/* Main Workspace with Collapsible Coral Left Sidebar */}
      <div className={`dash-layout ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
        <aside
          className={`dash-sidebar ${sidebarCollapsed ? 'is-collapsed' : ''}`}
          aria-label="Dashboard navigation"
        >
          <button
            type="button"
            className="dash-sidebar-toggle"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!sidebarCollapsed}
          >
            <ChevronLeft size={15} strokeWidth={2.5} />
          </button>

          <div className="dash-sidebar-profile">
            <div className="dash-sidebar-avatar" aria-hidden="true">
              <span className="dash-sidebar-avatar-text">{avatarInitials}</span>
            </div>
            {!sidebarCollapsed && (
              <div className="dash-sidebar-user">
                <span className="dash-sidebar-name">{displayName}</span>
                <span className="dash-sidebar-email" title={displayEmail}>
                  Level {stats.level} · {stats.xp.toLocaleString()} XP
                </span>
              </div>
            )}
          </div>

          <div className="dash-sidebar-divider" aria-hidden="true" />

          <nav className="dash-sidebar-nav" aria-label="Dashboard sections">
            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'all'}
              onClick={() => selectTab('all')}
              title="Overview"
            >
              <LayoutDashboard size={18} strokeWidth={2} />
              {!sidebarCollapsed && <span className="dash-side-label">Overview</span>}
            </button>
            <button
              type="button"
              className="dash-side-item dash-side-campus"
              onClick={() => goToRoute('/campus')}
              title="3D Campus"
            >
              <Compass size={18} strokeWidth={2} />
              {!sidebarCollapsed && (
                <>
                  <span className="dash-side-label">Campus</span>
                  <span className="dash-side-badge">3D</span>
                </>
              )}
            </button>
            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'courses'}
              onClick={() => selectTab('courses')}
              title="AI Courses"
            >
              <BookOpen size={18} strokeWidth={2} />
              {!sidebarCollapsed && (
                <>
                  <span className="dash-side-label">Courses</span>
                  <span className="dash-side-badge dash-side-badge-soft">AI</span>
                </>
              )}
            </button>

            <div className="dash-side-gap" aria-hidden="true" />

            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'reports'}
              onClick={() => selectTab('reports')}
              title="Reports"
            >
              <FileText size={18} strokeWidth={2} />
              {!sidebarCollapsed && <span>Reports</span>}
            </button>
            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'analytics'}
              onClick={() => selectTab('analytics')}
              title="Analytics"
            >
              <BarChart3 size={18} strokeWidth={2} />
              {!sidebarCollapsed && <span>Analytics</span>}
            </button>
            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'leaderboard'}
              onClick={selectLeaderboard}
              title="Leaderboard"
            >
              <Trophy size={18} strokeWidth={2} />
              {!sidebarCollapsed && <span>Leaderboard</span>}
            </button>
            <button
              type="button"
              className="dash-side-item"
              data-active={view === 'portfolio'}
              onClick={selectPortfolio}
              title="Portfolio"
            >
              <Briefcase size={18} strokeWidth={2} />
              {!sidebarCollapsed && <span>Portfolio</span>}
            </button>
          </nav>

          {!sidebarCollapsed && (
            <div className="dash-sidebar-art">
              <img
                src="/images/dashboard-pair-coding.jpg"
                alt="Codyssey learners pair programming together"
                loading="lazy"
              />
            </div>
          )}

          <div className="dash-sidebar-divider dash-sidebar-divider-bottom" aria-hidden="true" />

          <button
            type="button"
            className="dash-side-item"
            onClick={() => goToRoute('/')}
            title="Home"
          >
            <Home size={18} strokeWidth={2} />
            {!sidebarCollapsed && <span>Home</span>}
          </button>
        </aside>

        {/* Main Content */}
        <main className={`dash-main ${view === 'all' ? 'dash-main-overview' : ''}`}>
        {loading && !overview && (
          <div className="dash-card" role="status">
            <p className="dash-card-desc">Loading your learning dashboard…</p>
          </div>
        )}

        {offlinePreview && !loading && (
          <div className="dash-notice-bar" role="status">
            <span>Showing local preview data while the backend service on port 4000 is offline.</span>
            <button type="button" className="dash-btn-secondary dash-btn-sm" onClick={() => void load()}>
              <RefreshCw size={14} strokeWidth={2} />
              <span>Retry sync</span>
            </button>
          </div>
        )}

        {/* Section 1 & 2: Context Header + 4 Stat Cards (Overview only; Analytics/Reports/Leaderboard/Portfolio use dedicated page headers) */}
        {view === 'all' && (
          <>
        <DashReveal as="section" immediate className="dash-hero">
          <div className="dash-hero-copy">
            <div className="dash-hero-title-row">
              <h1 className="dash-hero-title">{displayName}</h1>
              <span className="dash-level-tag">Level {stats.level}</span>
              <span className="dash-mono dash-section-meta">{displayHandle}</span>
            </div>
            <div className="dash-hero-meta">
              <span className="dash-xp-inline">
                <span className="dash-xp-mini-track" aria-hidden="true">
                  <DashFillingLine ratio={levelPct / 100} tone="coral" delay={0.12} />
                </span>
                <span className="dash-mono">{xpIntoLevel}/250 XP</span>
              </span>
              <p className="dash-hero-sub">
                {xpToNext} XP to Level {stats.level + 1} · {stats.overall_progress_percent}% overall roadmap progress
              </p>
            </div>
          </div>

          <div className="dash-hero-actions">
            <button
              type="button"
              className="dash-btn-primary"
              onClick={() => navigateCampusUrl(mapBackendRouteToCampus(data.continue_learning.route))}
            >
              <Play size={15} strokeWidth={2} />
              <span>Continue Learning</span>
              <ArrowRight size={15} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="dash-btn-secondary"
              onClick={() => goToRoute('/campus')}
            >
              <Compass size={15} strokeWidth={1.8} />
              <span>Enter 3D Campus</span>
            </button>
          </div>
        </DashReveal>

        {/* Section 2: 4 Clean Interactive Stat Cards */}
        <DashReveal as="section" delay={0.04} immediate className="dash-stats-grid">
          <button
            type="button"
            className="dash-stat-card dash-stat-card-btn"
            onClick={() => selectTab('leaderboard')}
            title="Inspect XP standings in Leaderboard"
          >
            <div className="dash-stat-head">
              <span className="dash-stat-label">Total XP</span>
              <span className="dash-stat-meta">{xpToNext} XP to Lv {stats.level + 1}</span>
            </div>
            <span className="dash-stat-value">{stats.xp.toLocaleString()}</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={levelPct / 100} tone="amber" delay={0.08} />
            </div>
          </button>

          <button
            type="button"
            className="dash-stat-card dash-stat-card-btn"
            onClick={() => goToRoute('/labs')}
            title="Open Coding Labs"
          >
            <div className="dash-stat-head">
              <span className="dash-stat-label">Labs completed</span>
              <span className="dash-stat-meta">
                {devlabs ? `${devlabs.stats.exercises_done} exercises` : `${stats.projects_completed}/${stats.total_projects} projects`}
              </span>
            </div>
            <span className="dash-stat-value">{stats.lab_completion_percent}%</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={stats.lab_completion_percent / 100} tone="coral" delay={0.14} />
            </div>
          </button>

          <button
            type="button"
            className="dash-stat-card dash-stat-card-btn"
            onClick={() => selectTab('analytics')}
            title="Inspect solve accuracy in Analytics"
          >
            <div className="dash-stat-head">
              <span className="dash-stat-label">Problems solved</span>
              <span className="dash-stat-meta">Battle Arena</span>
            </div>
            <span className="dash-stat-value">
              {stats.problems_solved}/{stats.total_problems}
            </span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine
                ratio={stats.total_problems > 0 ? stats.problems_solved / stats.total_problems : 0}
                tone="sage"
                delay={0.2}
              />
            </div>
          </button>

          <button
            type="button"
            className="dash-stat-card dash-stat-card-btn"
            onClick={() => selectTab('courses')}
            title="Keep your streak alive in AI Course Studio"
          >
            <div className="dash-stat-head">
              <span className="dash-stat-label">Current streak</span>
              <span className="dash-stat-meta">Active days</span>
            </div>
            <span className="dash-stat-value">{stats.current_streak_days}d</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={Math.min(1, stats.current_streak_days / 14)} tone="gradient" delay={0.26} />
            </div>
          </button>
        </DashReveal>
          </>
        )}

        {/* COURSES TAB */}
        {view === 'courses' && (
          <Suspense
            fallback={
              <div className="dash-card" role="status">
                <p className="dash-card-desc">Loading AI Course Studio…</p>
              </div>
            }
          >
            <CourseStudio
              variant="dashboard"
              onBackToOverview={() => selectTab('all')}
              onXpEarned={() => void load()}
            />
          </Suspense>
        )}

        {/* PORTFOLIO TAB */}
        {view === 'portfolio' && (
          <DashReveal delay={0.04} immediate>
            <PortfolioBuilder
              defaultName={displayName}
              defaultUsername={data.username || 'anshsingh'}
              avatarInitials={avatarInitials}
              projects={projects}
            />
          </DashReveal>
        )}

        {/* OVERVIEW TAB */}
        {view === 'all' && (
          <>
            <DashReveal delay={0.08} tilt immediate>
              <LearningSkyline
                events={skylineEvents}
                currentStreakDays={stats.current_streak_days}
                onJumpToPractice={() => goToRoute('/labs')}
              />
            </DashReveal>

            {/* Clean Balanced 2-Row Below-the-Fold Overview */}
            <DashReveal delay={0.06} className="dash-ov-row">
              {/* Row 1 Left: Up Next + Quick AI Course Studio Launch */}
              <section className="dash-card dash-ov-card" aria-label="Continue learning and custom courses">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Up Next</h2>
                  <span className="dash-badge dash-badge-amber">{data.continue_learning.category}</span>
                </div>
                <DashSectionRule accent="amber" />

                <div className="dash-ov-focus-block">
                  <div className="dash-ov-focus-head">
                    <h3 className="dash-card-title">{data.continue_learning.title}</h3>
                    <span className="dash-mono dash-section-meta">{data.continue_learning.progress_percent}%</span>
                  </div>
                  <p className="dash-card-desc">{data.continue_learning.subtitle}</p>
                  <div className="dash-progress-track">
                    <DashFillingLine
                      ratio={Math.min(1, data.continue_learning.progress_percent / 100)}
                      tone="amber"
                      delay={0.08}
                    />
                  </div>
                  <div className="dash-ov-action-row">
                    <button
                      type="button"
                      className="dash-btn-primary dash-btn-sm"
                      onClick={() => navigateCampusUrl(mapBackendRouteToCampus(data.continue_learning.route))}
                    >
                      <span>Resume module</span>
                      <ArrowRight size={14} strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      className="dash-btn-secondary dash-btn-sm"
                      onClick={() => goToRoute(nextPractice ? nextPractice.route : '/labs')}
                    >
                      <span>{nextPractice ? nextPractice.title : 'Quick Practice'}</span>
                      <ArrowRight size={14} strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <div className="dash-ov-course-promo">
                  <div className="dash-ov-promo-copy">
                    <span className="dash-ov-promo-kicker">
                      <Sparkles size={14} strokeWidth={2.2} />
                      <span>AI Course Studio</span>
                    </span>
                    <p className="dash-ov-promo-text">
                      Pick any topic &amp; preferred language for AI-ranked YouTube lessons, handwritten notes, and transcripts.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="dash-btn-primary dash-btn-sm"
                    onClick={() => selectTab('courses')}
                  >
                    <BookOpen size={14} strokeWidth={2} />
                    <span>Design Course</span>
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                </div>
              </section>

              {/* Row 1 Right: 3D Knowledge Campus Portal */}
              <section className="dash-card dash-card-campus dash-ov-card" aria-label="Knowledge Campus">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">3D Knowledge Campus</h2>
                  <span className="dash-mono dash-section-meta">
                    {campusMilestones}/{objectives.length} milestones
                  </span>
                </div>
                <DashSectionRule accent="coral" />

                <p className="dash-card-desc">
                  Walk straight into Temple Classroom, Reverse Classroom, Coding Labs, or Coding Battle Arena.
                </p>

                <div className="dash-progress-track">
                  <DashFillingLine
                    ratio={objectives.length > 0 ? campusMilestones / objectives.length : 0}
                    tone="coral"
                    delay={0.1}
                  />
                </div>

                <div className="dash-district-grid">
                  {CAMPUS_DISTRICTS.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className="dash-district-chip"
                      onClick={() => goToRoute(d.id === 'learn' ? '/classroom/courses' : d.route)}
                    >
                      <span>{d.label}</span>
                      <ArrowRight size={13} strokeWidth={2} />
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="dash-btn-primary"
                  onClick={() => goToRoute('/campus')}
                >
                  <Compass size={15} strokeWidth={2} />
                  <span>Enter 3D Campus</span>
                  <ArrowRight size={15} strokeWidth={2} />
                </button>
              </section>
            </DashReveal>

            <DashReveal delay={0.1} className="dash-ov-row">
              {/* Row 2 Left: Compact 2x2 Learning Tracks Grid */}
              <section className="dash-card dash-ov-card" aria-label="Learning Tracks">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Learning Tracks</h2>
                  <span className="dash-section-meta">{data.lab_categories.length} active tracks</span>
                </div>
                <DashSectionRule accent="coral" />

                <div className="dash-ov-tracks-grid">
                  {data.lab_categories.map((cat, idx) => {
                    const pct =
                      cat.total_modules > 0
                        ? Math.round((cat.completed_modules / cat.total_modules) * 100)
                        : 0
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        className="dash-track-row"
                        onClick={() => goToRoute(mapBackendRouteToCampus(cat.route))}
                      >
                        <div className="dash-track-head">
                          <span>{cat.name}</span>
                          <span className="dash-mono dash-section-meta">{pct}%</span>
                        </div>
                        <span className="dash-track-sub">
                          {cat.completed_modules}/{cat.total_modules} modules · {cat.tagline}
                        </span>
                        <div className="dash-progress-track">
                          <DashFillingLine
                            ratio={pct / 100}
                            tone="gradient"
                            delay={0.05 + idx * 0.05}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>

              {/* Row 2 Right: Interactive Performance Pulse & Quick Links */}
              <section className="dash-card dash-ov-card" aria-label="Performance pulse and reports">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Performance Pulse</h2>
                  <span className="dash-badge dash-badge-mint">Grade {performanceSummary.letterGrade}</span>
                </div>
                <DashSectionRule accent="amber" />

                <div className="dash-pulse-list">
                  <button
                    type="button"
                    className="dash-pulse-row"
                    onClick={() => selectTab('leaderboard')}
                  >
                    <div>
                      <strong>Leaderboard Standing</strong>
                      <span>
                        Rank #{performanceSummary.overallRank} of {performanceSummary.totalLearners} ·{' '}
                        {performanceSummary.xpBehindTop3Weekly > 0
                          ? `${performanceSummary.xpBehindTop3Weekly} XP behind weekly Top 3`
                          : 'On weekly podium'}
                      </span>
                    </div>
                    <ArrowRight size={15} strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    className="dash-pulse-row"
                    onClick={() => selectTab('analytics')}
                  >
                    <div>
                      <strong>3D Mastery Analytics</strong>
                      <span>
                        {performanceSummary.overallScore}% composite mastery · {performanceSummary.solveAccuracyPercent}% accuracy
                      </span>
                    </div>
                    <ArrowRight size={15} strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    className="dash-pulse-row"
                    onClick={() => selectTab('reports')}
                  >
                    <div>
                      <strong>Official Codyssey Report Card</strong>
                      <span>Preview full academic summary &amp; download verified PDF</span>
                    </div>
                    <ArrowRight size={15} strokeWidth={2} />
                  </button>

                  <button
                    type="button"
                    className="dash-pulse-row"
                    onClick={() => goToRoute('/labs/map/fullstack')}
                  >
                    <div>
                      <strong>{inProgressProjects[0] ? inProgressProjects[0].title : 'Studio Projects'}</strong>
                      <span>
                        {inProgressProjects[0]
                          ? `${inProgressProjects[0].category} · ${inProgressProjects[0].difficulty}`
                          : completedProjectsList.length > 0
                            ? `${completedProjectsList.length} studio projects completed`
                            : 'Build full-stack projects inside Coding Labs'}
                      </span>
                    </div>
                    <ArrowRight size={15} strokeWidth={2} />
                  </button>
                </div>
              </section>
            </DashReveal>
          </>
        )}

        {/* REPORTS TAB */}
        {view === 'reports' && (
          <ReportsSection
            summary={performanceSummary}
            devlabs={devlabs}
            teaching={teaching}
            debugging={debugging}
            achievements={achievements}
            latestTeachingDate={latestTeachingDate}
            latestDebugDate={latestDebugDate}
            onOpenAnalytics={() => selectTab('analytics')}
            onBackToOverview={() => selectTab('all')}
            onNavigate={(route) => goToRoute(mapBackendRouteToCampus(route))}
          />
        )}

        {/* ANALYTICS TAB */}
        {view === 'analytics' && (
          <AnalyticsSection
            summary={performanceSummary}
            debugging={debugging}
            teaching={teaching}
            activityWidget={activityWidget}
            onOpenReports={() => selectTab('reports')}
            onBackToOverview={() => selectTab('all')}
            onNavigate={(route) => goToRoute(mapBackendRouteToCampus(route))}
          />
        )}

        {/* LEADERBOARD TAB */}
        {view === 'leaderboard' && (
          <LeaderboardSection
            summary={resolvedLeaderboardSummary}
            isOfflinePreview={offlinePreview || !leaderboardSummary}
            onBackToOverview={() => selectTab('all')}
            onJumpToArena={() => goToRoute('/arena/dsa')}
          />
        )}
      </main>
      </div>

      {/* Sign In / Register Modal */}
      {authMode !== 'none' && (
        <div
          className="dash-auth-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Account authentication"
          onClick={(event) => {
            if (event.target === event.currentTarget) setAuthMode('none')
          }}
        >
          <form className="dash-auth-card" onSubmit={handleAuthSubmit}>
            <div className="dash-card-top">
              <h2 className="dash-card-title">
                {authMode === 'login'
                  ? 'Sign in to Codyssey'
                  : authMode === 'recover'
                    ? 'Reset Password'
                    : 'Create Account'}
              </h2>
              <button
                type="button"
                className="dash-btn-secondary dash-btn-sm"
                onClick={() => {
                  setAuthError(null)
                  setAuthNotice(null)
                  setAuthMode(authMode === 'login' ? 'register' : 'login')
                }}
              >
                {authMode === 'login' ? 'New account' : 'Have account'}
              </button>
            </div>
            {authMode === 'register' && (
              <>
                <label>
                  Full name
                  <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                </label>
                <label>
                  Username
                  <input value={username} onChange={(e) => setUsername(e.target.value)} required />
                </label>
              </>
            )}
            <label>
              Email
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            {authMode !== 'recover' && (
              <label>
                Password
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </label>
            )}
            {authNotice && (
              <p className="dash-card-desc" role="status" style={{ color: '#1f633d', fontWeight: 600 }}>
                {authNotice}
              </p>
            )}
            {authError && (
              <p className="dash-auth-error" role="alert">
                {authError}
              </p>
            )}
            <div className="dash-row" style={{ flexWrap: 'wrap', gap: 8 }}>
              <button type="submit" className="dash-btn-primary" disabled={submitting}>
                {submitting
                  ? 'Submitting…'
                  : authMode === 'login'
                    ? 'Sign in'
                    : authMode === 'recover'
                      ? 'Send recovery email'
                      : 'Create account'}
              </button>
              {authMode === 'login' && authService.isSupabaseAuthEnabled() && (
                <button
                  type="button"
                  className="dash-btn-secondary dash-btn-sm"
                  onClick={() => {
                    setAuthError(null)
                    setAuthNotice(null)
                    setAuthMode('recover')
                  }}
                >
                  Forgot password?
                </button>
              )}
              <button
                type="button"
                className="dash-btn-secondary"
                onClick={() => {
                  setAuthError(null)
                  setAuthNotice(null)
                  setAuthMode('none')
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
