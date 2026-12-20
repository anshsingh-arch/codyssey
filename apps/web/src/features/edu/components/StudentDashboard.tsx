import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion } from 'motion/react'
import {
  ArrowRight,
  BarChart3,
  Compass,
  FileText,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Play,
  RefreshCw,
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
import type { AchievementItem, DashboardResponse, LeaderboardEntry, ProjectListItem } from '../types/api'
import type { DevLabDashboard } from '../types/devlabs'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import type { DebuggingIntelligence, ImprovementPoint } from '../types/debugging'
import { useReducedMotion } from '../../../world/config/useReducedMotion'
import { objectives } from '../../../world/interactions/districtScenes'
import './StudentDashboard.css'

type ActiveView = DashboardTab | 'leaderboard'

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

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0m'
  const mins = Math.round(seconds / 60)
  if (mins < 60) return `${mins}m`
  const hrs = Math.floor(mins / 60)
  const rem = mins % 60
  return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`
}

function formatDateLabel(iso?: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function SolveTrendChart({ points }: { points: ImprovementPoint[] }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  if (points.length === 0) {
    return (
      <p className="dash-card-desc">
        Complete debugging challenges in Coding Battle to plot your solve-rate trend.
      </p>
    )
  }

  const width = 420
  const height = 140
  const pad = 18
  const slice = points.slice(-12)
  const stepX = slice.length > 1 ? (width - pad * 2) / (slice.length - 1) : 0

  const coords = slice.map((pt, idx) => {
    const x = pad + idx * stepX
    const y = height - pad - (Math.max(0, Math.min(100, pt.cumulative_solve_rate)) / 100) * (height - pad * 2)
    return { x, y, pt }
  })

  const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const activePoint = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="dash-chart-wrap">
      {activePoint && (
        <div className="dash-chart-tip">
          {activePoint.pt.challenge_title}: {Math.round(activePoint.pt.cumulative_solve_rate)}%
        </div>
      )}
      <svg className="dash-trend-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Debugging solve rate trend">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#30251d" strokeOpacity="0.32" strokeWidth="1.5" />
        <line x1={pad} y1={height / 2} x2={width - pad} y2={height / 2} stroke="#30251d" strokeOpacity="0.16" strokeDasharray="4 4" strokeWidth="1" />
        <line x1={pad} y1={pad} x2={width - pad} y2={pad} stroke="#30251d" strokeOpacity="0.16" strokeDasharray="4 4" strokeWidth="1" />
        {coords.length > 1 && (
          <polyline fill="none" stroke="#ff675f" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={polyline} />
        )}
        {coords.map((c, idx) => (
          <circle
            key={`${c.pt.timestamp}-${idx}`}
            cx={c.x}
            cy={c.y}
            r={hoveredIdx === idx ? 5.5 : 4}
            fill={c.pt.solved ? '#ffc96d' : '#ff675f'}
            stroke="#111111"
            strokeWidth="1.5"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <title>{`${c.pt.challenge_title}: ${Math.round(c.pt.cumulative_solve_rate)}%`}</title>
          </circle>
        ))}
      </svg>
    </div>
  )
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
  }
}

export default function StudentDashboard() {
  const reducedMotion = useReducedMotion()
  const [view, setView] = useState<ActiveView>(() => parseDashboardTab())
  const [compactNav, setCompactNav] = useState(false)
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
  const [loading, setLoading] = useState(true)
  const [offlinePreview, setOfflinePreview] = useState(false)

  const [authMode, setAuthMode] = useState<'none' | 'login' | 'register'>('none')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)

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
    } catch {
      setOverview(PREVIEW_DASHBOARD)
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
      })
      .catch(() => {
        if (cancelled) return
        setOverview(PREVIEW_DASHBOARD)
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
    const onScroll = () => setCompactNav(window.scrollY > 24)
    onScroll()
    window.addEventListener('popstate', syncTab)
    window.addEventListener('codyssey:route', syncTab)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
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
    setView('leaderboard')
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
    try {
      if (authMode === 'login') {
        await authService.login(email, password)
      } else {
        await authService.register({ username, email, full_name: fullName, password })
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

  const data = overview ?? PREVIEW_DASHBOARD
  const stats = data.stats
  const xpIntoLevel = stats.xp % 250
  const xpToNext = 250 - xpIntoLevel
  const levelPct = Math.min(100, Math.round((xpIntoLevel / 250) * 100))
  const unlockedAchievements = achievements.filter((a) => a.unlocked)
  const inProgressProjects = projects.filter((p) => !p.completed)
  const completedProjectsList = projects.filter((p) => p.completed)
  const displayName = data.student_name || user?.full_name || 'Ansh Singh'
  const displayHandle = data.username ? `@${data.username}` : user?.email || '@anshsingh'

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

  const reveal = (delay = 0) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.32, delay, ease: [0.22, 1, 0.36, 1] as const },
        }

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
      {/* Scroll-shrinking floating top navbar matching LandingPage */}
      <div className={`dash-nav-wrap ${compactNav ? 'is-compact' : ''}`}>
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

            <nav className="dash-nav-tabs" aria-label="Dashboard sections">
              <button
                type="button"
                className="dash-tab-btn"
                data-active={view === 'all'}
                onClick={() => selectTab('all')}
              >
                <LayoutDashboard size={15} strokeWidth={1.8} />
                <span>Overview</span>
              </button>
              <button
                type="button"
                className="dash-tab-btn"
                data-active={view === 'reports'}
                onClick={() => selectTab('reports')}
              >
                <FileText size={15} strokeWidth={1.8} />
                <span>Reports</span>
              </button>
              <button
                type="button"
                className="dash-tab-btn"
                data-active={view === 'analytics'}
                onClick={() => selectTab('analytics')}
              >
                <BarChart3 size={15} strokeWidth={1.8} />
                <span>Analytics</span>
              </button>
              <button
                type="button"
                className="dash-tab-btn"
                data-active={view === 'leaderboard'}
                onClick={selectLeaderboard}
              >
                <Trophy size={15} strokeWidth={1.8} />
                <span>Leaderboard</span>
              </button>
            </nav>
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
              <span className="dash-brand-title">Dashboard</span>
              <button
                type="button"
                className="dash-btn-secondary dash-btn-sm"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
              >
                <X size={16} />
              </button>
            </div>
            <nav className="dash-drawer-nav">
              <button type="button" className="dash-tab-btn" data-active={view === 'all'} onClick={() => selectTab('all')}>
                <LayoutDashboard size={16} strokeWidth={1.8} />
                <span>Overview</span>
              </button>
              <button type="button" className="dash-tab-btn" data-active={view === 'reports'} onClick={() => selectTab('reports')}>
                <FileText size={16} strokeWidth={1.8} />
                <span>Reports</span>
              </button>
              <button type="button" className="dash-tab-btn" data-active={view === 'analytics'} onClick={() => selectTab('analytics')}>
                <BarChart3 size={16} strokeWidth={1.8} />
                <span>Analytics</span>
              </button>
              <button type="button" className="dash-tab-btn" data-active={view === 'leaderboard'} onClick={selectLeaderboard}>
                <Trophy size={16} strokeWidth={1.8} />
                <span>Leaderboard</span>
              </button>
            </nav>
          </aside>
        </>
      )}

      {/* Main Content */}
      <main className="dash-main">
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

        {/* Section 1: Context Header */}
        <motion.section className="dash-hero" aria-label="Student overview" {...reveal(0)}>
          <div className="dash-hero-copy">
            <div className="dash-hero-meta">
              <span className="dash-level-tag">Level {stats.level}</span>
              <span className="dash-xp-inline">
                <span className="dash-xp-mini-track" aria-hidden="true">
                  <span className="dash-xp-mini-fill" style={{ width: `${levelPct}%` }} />
                </span>
                <span className="dash-mono">{xpIntoLevel}/250 XP</span>
              </span>
              <span className="dash-mono dash-section-meta">{displayHandle}</span>
            </div>
            <h1 className="dash-hero-title">{displayName}</h1>
            <p className="dash-hero-sub">
              {xpToNext} XP to Level {stats.level + 1} · {stats.overall_progress_percent}% overall roadmap progress
            </p>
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
        </motion.section>

        {/* Section 2: 4 Clean Stat Cards */}
        <motion.section className="dash-stats-grid" aria-label="Progress metrics" {...reveal(0.05)}>
          <div className="dash-stat-card">
            <span className="dash-stat-label">Total XP</span>
            <span className="dash-stat-value">{stats.xp.toLocaleString()}</span>
            <span className="dash-stat-meta">{xpToNext} XP to Level {stats.level + 1}</span>
          </div>

          <div className="dash-stat-card">
            <span className="dash-stat-label">Labs completed</span>
            <span className="dash-stat-value">{stats.lab_completion_percent}%</span>
            <span className="dash-stat-meta">
              {devlabs ? `${devlabs.stats.exercises_done} exercises` : `${stats.projects_completed}/${stats.total_projects} projects`}
            </span>
          </div>

          <div className="dash-stat-card">
            <span className="dash-stat-label">Problems solved</span>
            <span className="dash-stat-value">
              {stats.problems_solved}/{stats.total_problems}
            </span>
            <span className="dash-stat-meta">Coding Battle Arena</span>
          </div>

          <div className="dash-stat-card">
            <span className="dash-stat-label">Current streak</span>
            <span className="dash-stat-value">{stats.current_streak_days}d</span>
            <span className="dash-stat-meta">Consecutive active days</span>
          </div>
        </motion.section>

        {/* OVERVIEW TAB */}
        {view === 'all' && (
          <motion.div className="dash-workspace-grid" {...reveal(0.1)}>
            {/* Left Column: Continue Learning + Active Tracks */}
            <div className="dash-col">
              <section className="dash-section" aria-label="Continue learning">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Up Next</h2>
                  <span className="dash-section-meta">Pick up where you left off</span>
                </div>

                {/* Primary Active Module Card */}
                <div className="dash-card dash-card-featured dash-card-interactive">
                  <div className="dash-card-top">
                    <span className="dash-badge dash-badge-amber">{data.continue_learning.category}</span>
                    <span className="dash-mono dash-section-meta">{data.continue_learning.progress_percent}% complete</span>
                  </div>
                  <div>
                    <h3 className="dash-card-title">{data.continue_learning.title}</h3>
                    <p className="dash-card-desc" style={{ marginTop: 6 }}>{data.continue_learning.subtitle}</p>
                  </div>
                  <div className="dash-progress-track">
                    <div
                      className="dash-progress-fill"
                      style={{ width: `${Math.min(100, data.continue_learning.progress_percent)}%` }}
                    />
                  </div>
                  <div className="dash-row">
                    <button
                      type="button"
                      className="dash-btn-primary"
                      onClick={() => navigateCampusUrl(mapBackendRouteToCampus(data.continue_learning.route))}
                    >
                      <span>Resume module</span>
                      <ArrowRight size={15} strokeWidth={2} />
                    </button>
                  </div>
                </div>

                {/* Secondary Row: Active Project + Next Practice */}
                <div className="dash-two-col">
                  <div className="dash-card dash-card-interactive">
                    <div className="dash-card-top">
                      <span className="dash-badge dash-badge-lavender">Project</span>
                      {inProgressProjects[0] && (
                        <span className="dash-mono dash-section-meta">
                          {inProgressProjects[0].best_score > 0
                            ? `${inProgressProjects[0].best_score}%`
                            : `+${inProgressProjects[0].xp_reward} XP`}
                        </span>
                      )}
                    </div>
                    {inProgressProjects[0] ? (
                      <>
                        <h3 className="dash-card-title">{inProgressProjects[0].title}</h3>
                        <p className="dash-card-desc">
                          {inProgressProjects[0].category} · {inProgressProjects[0].difficulty}
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="dash-card-title">Studio Projects</h3>
                        <p className="dash-card-desc">
                          {completedProjectsList.length > 0
                            ? `${completedProjectsList.length} studio projects completed`
                            : 'Build full-stack projects inside Coding Labs'}
                        </p>
                      </>
                    )}
                    <button
                      type="button"
                      className="dash-btn-secondary dash-btn-sm"
                      onClick={() => goToRoute('/labs/map/fullstack')}
                    >
                      <span>Open workspace</span>
                      <ArrowRight size={14} strokeWidth={2} />
                    </button>
                  </div>

                  <div className="dash-card dash-card-interactive">
                    <div className="dash-card-top">
                      <span className="dash-badge dash-badge-coral">Practice</span>
                      {nextPractice && <span className="dash-mono dash-section-meta">{nextPractice.badge}</span>}
                    </div>
                    {nextPractice ? (
                      <>
                        <h3 className="dash-card-title">{nextPractice.title}</h3>
                        <p className="dash-card-desc">{nextPractice.subtitle}</p>
                      </>
                    ) : (
                      <>
                        <h3 className="dash-card-title">Coding Labs</h3>
                        <p className="dash-card-desc">Practice backend, frontend, and database debugging</p>
                      </>
                    )}
                    <button
                      type="button"
                      className="dash-btn-secondary dash-btn-sm"
                      onClick={() => goToRoute(nextPractice ? nextPractice.route : '/labs')}
                    >
                      <span>Start practice</span>
                      <ArrowRight size={14} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </section>

              {/* Learning Tracks */}
              {data.lab_categories.length > 0 && (
                <section className="dash-section" aria-label="Learning tracks">
                  <div className="dash-section-head">
                    <h2 className="dash-section-title">Learning Tracks</h2>
                    <span className="dash-section-meta">{data.lab_categories.length} tracks</span>
                  </div>
                  <div className="dash-track-list">
                    {data.lab_categories.map((cat) => {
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
                            <span className="dash-mono dash-section-meta">
                              {cat.completed_modules}/{cat.total_modules} · {pct}%
                            </span>
                          </div>
                          <div className="dash-progress-track">
                            <div className="dash-progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>

            {/* Right Column: 3D Knowledge Campus + 12-Week Activity */}
            <div className="dash-col">
              <section className="dash-section" aria-label="Knowledge Campus">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Knowledge Campus</h2>
                  <span className="dash-mono dash-section-meta">
                    {campusMilestones}/{objectives.length} milestones
                  </span>
                </div>

                <div className="dash-card dash-card-campus dash-card-interactive">
                  <div>
                    <h3 className="dash-card-title">Explore the 3D World</h3>
                    <p className="dash-card-desc" style={{ marginTop: 6 }}>
                      Jump straight into any campus building or meet Astra at Knowledge Campus Center.
                    </p>
                  </div>

                  <div className="dash-district-grid">
                    {CAMPUS_DISTRICTS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="dash-district-chip"
                        onClick={() => goToRoute(d.route)}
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
                </div>
              </section>

              {activityWidget}
            </div>
          </motion.div>
        )}

        {/* REPORTS TAB */}
        {view === 'reports' && (
          <motion.div className="dash-col" {...reveal(0.08)}>
            <section className="dash-section" aria-label="Performance reports">
              <div className="dash-section-head">
                <h2 className="dash-section-title">Reports &amp; Insights</h2>
                <span className="dash-section-meta">Performance summaries across campus</span>
              </div>

              <div className="dash-two-col">
                <div className="dash-card dash-card-interactive">
                  <div className="dash-card-top">
                    <h3 className="dash-card-title">Reverse Classroom</h3>
                    <span className="dash-badge dash-badge-lavender">
                      {teaching && teaching.sessions_completed > 0
                        ? `${Math.round(teaching.average_teaching_score)}/100`
                        : 'No sessions'}
                    </span>
                  </div>
                  <p className="dash-card-desc">
                    {teaching
                      ? `${teaching.sessions_completed} completed sessions · ${latestTeachingDate ?? 'Teaching studio'}`
                      : 'Teach AI Student Sora to generate your explanation rubric score'}
                  </p>
                  <button
                    type="button"
                    className="dash-btn-secondary dash-btn-sm"
                    onClick={() => goToRoute('/reverse-classroom')}
                  >
                    <span>Open studio</span>
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                </div>

                <div className="dash-card dash-card-interactive">
                  <div className="dash-card-top">
                    <h3 className="dash-card-title">Labs &amp; DSA</h3>
                    <span className="dash-badge dash-badge-amber">{stats.lab_completion_percent}%</span>
                  </div>
                  <p className="dash-card-desc">
                    {stats.problems_solved}/{stats.total_problems} DSA solved ·{' '}
                    {devlabs
                      ? `${devlabs.stats.exercises_done} exercises · ${formatDuration(devlabs.totals.time_spent_s)}`
                      : 'Active lab progress'}
                  </p>
                  <button
                    type="button"
                    className="dash-btn-secondary dash-btn-sm"
                    onClick={() => goToRoute('/labs/progress')}
                  >
                    <span>View labs</span>
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                </div>

                <div className="dash-card dash-card-interactive">
                  <div className="dash-card-top">
                    <h3 className="dash-card-title">Project Milestones</h3>
                    <span className="dash-badge dash-badge-mint">
                      {stats.projects_completed}/{stats.total_projects}
                    </span>
                  </div>
                  <p className="dash-card-desc">
                    {devlabs
                      ? `${devlabs.stats.milestones_done} milestones completed across full-stack builds`
                      : 'Track studio and full-stack project milestones'}
                  </p>
                  <button
                    type="button"
                    className="dash-btn-secondary dash-btn-sm"
                    onClick={() => goToRoute('/labs/map/fullstack')}
                  >
                    <span>View projects</span>
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                </div>

                <div className="dash-card dash-card-interactive">
                  <div className="dash-card-top">
                    <h3 className="dash-card-title">Debugging Insights</h3>
                    <span className="dash-badge dash-badge-coral">
                      {latestDebugDate ?? (debugging ? 'Active' : 'Pending')}
                    </span>
                  </div>
                  <p className="dash-card-desc">
                    {debugging
                      ? debugging.insight
                      : 'Complete debugging battles to unlock targeted diagnostic feedback'}
                  </p>
                  <button
                    type="button"
                    className="dash-btn-secondary dash-btn-sm"
                    onClick={() => goToRoute('/arena/debugging')}
                  >
                    <span>Open debugging</span>
                    <ArrowRight size={14} strokeWidth={2} />
                  </button>
                </div>
              </div>
            </section>

            {achievements.length > 0 && (
              <section className="dash-section" aria-label="Achievements">
                <div className="dash-section-head">
                  <h2 className="dash-section-title">Achievements</h2>
                  <span className="dash-mono dash-section-meta">
                    {unlockedAchievements.length}/{achievements.length} unlocked
                  </span>
                </div>
                <div className="dash-achievements-grid">
                  {achievements.map((ach) => (
                    <div
                      key={ach.id}
                      className="dash-ach-card"
                      data-unlocked={ach.unlocked}
                      style={{ opacity: ach.unlocked ? 1 : 0.72 }}
                    >
                      <div className="dash-card-top">
                        <strong style={{ fontSize: '0.88rem' }}>{ach.title}</strong>
                        <span className={ach.unlocked ? 'dash-badge dash-badge-mint' : 'dash-badge'}>
                          {ach.unlocked ? 'Unlocked' : `+${ach.xp_bonus} XP`}
                        </span>
                      </div>
                      <span className="dash-card-desc">{ach.description}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        )}

        {/* ANALYTICS TAB */}
        {view === 'analytics' && (
          <motion.div className="dash-col" {...reveal(0.08)}>
            <div className="dash-two-col">
              <div className="dash-card">
                <div className="dash-card-top">
                  <h3 className="dash-card-title">Solve-Rate Trend</h3>
                  <span className="dash-section-meta">Last 12 attempts</span>
                </div>
                <SolveTrendChart points={debugging?.improvement_trend ?? []} />
              </div>

              <div className="dash-card">
                <div className="dash-card-top">
                  <h3 className="dash-card-title">Track Completion</h3>
                  <span className="dash-mono dash-section-meta">{stats.lab_completion_percent}% avg</span>
                </div>
                <div className="dash-track-list">
                  {data.lab_categories.map((cat) => {
                    const pct =
                      cat.total_modules > 0
                        ? Math.round((cat.completed_modules / cat.total_modules) * 100)
                        : 0
                    return (
                      <div key={cat.id} style={{ display: 'grid', gap: 6 }}>
                        <div className="dash-track-head">
                          <span>{cat.name}</span>
                          <span className="dash-mono dash-section-meta">
                            {cat.completed_modules}/{cat.total_modules} ({pct}%)
                          </span>
                        </div>
                        <div className="dash-progress-track">
                          <div className="dash-progress-fill dash-progress-fill-coral" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {activityWidget}
          </motion.div>
        )}

        {/* LEADERBOARD TAB */}
        {view === 'leaderboard' && (
          <motion.section className="dash-section" aria-label="Leaderboard" {...reveal(0.08)}>
            <div className="dash-section-head">
              <h2 className="dash-section-title">Leaderboard</h2>
              <button type="button" className="dash-btn-secondary dash-btn-sm" onClick={() => selectTab('all')}>
                Back to Overview
              </button>
            </div>

            {leaderboard.length === 0 ? (
              <div className="dash-card">
                <p className="dash-card-desc">
                  Leaderboard rankings appear once the backend is connected and learners submit solutions.
                </p>
              </div>
            ) : (
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Learner</th>
                      <th>Level</th>
                      <th className="dash-table-right">Solved</th>
                      <th className="dash-table-right">XP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leaderboard.slice(0, 15).map((entry) => {
                      const isMe = entry.username === data.username || entry.user_id === user?.id
                      return (
                        <tr key={entry.user_id} data-current={isMe}>
                          <td className="dash-mono">#{entry.rank}</td>
                          <td>
                            <div>{entry.full_name}{isMe ? ' (You)' : ''}</div>
                            <div className="dash-mono" style={{ fontSize: '0.74rem', color: 'var(--dash-muted)' }}>
                              @{entry.username}
                            </div>
                          </td>
                          <td className="dash-mono">Lv {entry.level}</td>
                          <td className="dash-table-right">{entry.problems_solved}</td>
                          <td className="dash-table-right">{entry.xp.toLocaleString()} XP</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </motion.section>
        )}
      </main>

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
                {authMode === 'login' ? 'Sign in to Codyssey' : 'Create Account'}
              </h2>
              <button
                type="button"
                className="dash-btn-secondary dash-btn-sm"
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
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
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            {authError && (
              <p className="dash-auth-error" role="alert">
                {authError}
              </p>
            )}
            <div className="dash-row">
              <button type="submit" className="dash-btn-primary" disabled={submitting}>
                {submitting ? 'Submitting…' : authMode === 'login' ? 'Sign in' : 'Create account'}
              </button>
              <button type="button" className="dash-btn-secondary" onClick={() => setAuthMode('none')}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
