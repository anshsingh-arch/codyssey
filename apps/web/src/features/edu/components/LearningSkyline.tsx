import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Calendar, CheckCircle2, Flame, Sparkles, TrendingUp } from 'lucide-react'
import { useReducedMotion } from '../../../world/config/useReducedMotion'

export type SkylineCategory = 'labs' | 'arena' | 'debugging' | 'teaching'

export interface SkylineEvent {
  id: string
  timestamp: string
  category: SkylineCategory
  title: string
  detail: string
  passed: boolean
  xp: number
}

export interface LearningSkylineProps {
  events: SkylineEvent[]
  currentStreakDays?: number
  onJumpToPractice?: () => void
}

interface DayCell {
  week: number
  day: number
  dayOfWeek: number
  iso: string
  label: string
  count: number
  liveCount: number
  passedCount: number
  xpTotal: number
  events: SkylineEvent[]
  level: 0 | 1 | 2 | 3 | 4
  isToday: boolean
}

interface ProjectedBar {
  cell: DayCell
  depth: number
  screenX: number
  screenY: number
  topPoly: Array<[number, number]>
  leftPoly: Array<[number, number]>
  rightPoly: Array<[number, number]>
}

const DEFAULT_YAW = 0.08
const DEFAULT_PITCH = 0.56
const WEEKS = 52
const DAYS = 7
const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

const CATEGORY_LABELS: Record<'all' | SkylineCategory, string> = {
  all: 'All',
  labs: 'Coding Labs',
  arena: 'Battle Arena',
  debugging: 'Debugging',
  teaching: 'Reverse Class',
}

const CATEGORY_BADGE_CLASS: Record<SkylineCategory, string> = {
  labs: 'dash-badge-amber',
  arena: 'dash-badge-coral',
  debugging: 'dash-badge-mint',
  teaching: 'dash-badge-lavender',
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, { top: string; left: string; right: string }> = {
  0: { top: '#e7d7cb', left: '#d4bfb0', right: '#c3ab9b' },
  1: { top: '#f0b882', left: '#d3955d', right: '#b57945' },
  2: { top: '#f2826c', left: '#d8634d', right: '#b84b38' },
  3: { top: '#dc4539', left: '#bd3127', right: '#99221a' },
  4: { top: '#b82a20', left: '#941c14', right: '#70120c' },
}

const TODAY_COLORS = {
  top: '#ffc94a',
  left: '#d49a1f',
  right: '#a97710',
}

const SAMPLE_TITLES: Record<SkylineCategory, string[]> = {
  labs: ['FastAPI Auth Middleware', 'React State Hooks Lab', 'SQL Query Indexing', 'Async Worker Queue'],
  arena: ['Two-Pointer Window', 'Binary Search Bounds', 'Graph BFS Shortest Path', 'Dynamic Knapsack'],
  debugging: ['Fix Race Condition in API', 'Resolve N+1 DB Query', 'Patch JWT Expiry Bug', 'Fix Memory Leak in Hook'],
  teaching: ['Explain Event Loop', 'Teach REST vs GraphQL', 'Walkthrough Recursion', 'Explain ACID Transactions'],
}

function seededWave(week: number, day: number): number {
  const cluster =
    Math.sin(week * 0.42 + 0.5) * 0.5 +
    Math.cos(week * 0.91 - 0.8) * 0.32 +
    Math.sin((week + day) * 0.67) * 0.28
  const hash = Math.abs(Math.sin(week * 12.9898 + day * 78.233) * 43758.5453) % 1
  if (cluster < -0.28 && hash < 0.65) return 0
  if (hash < 0.16) return 0
  const intensity = Math.max(0, cluster + 0.72) * (0.45 + hash * 0.95)
  if (intensity < 0.48) return 1
  if (intensity < 0.85) return Math.round(2 + hash * 2)
  if (intensity < 1.25) return Math.round(4 + hash * 3)
  return Math.round(7 + hash * 4)
}

function synthesizeSampleEvents(iso: string, week: number, day: number, count: number): SkylineEvent[] {
  const categories: SkylineCategory[] = ['labs', 'arena', 'debugging', 'teaching']
  const list: SkylineEvent[] = []
  for (let i = 0; i < count; i++) {
    const cat = categories[(week + day + i) % categories.length] ?? 'labs'
    const titles = SAMPLE_TITLES[cat]
    const title = titles[(week * 3 + day + i) % titles.length] ?? 'Guided Practice'
    const passed = (week + day + i) % 5 !== 0
    list.push({
      id: `sample-${iso}-${i}`,
      timestamp: `${iso}T12:00:00.000Z`,
      category: cat,
      title,
      detail: passed ? 'Completed (sample)' : 'Attempted (sample)',
      passed,
      xp: passed ? 45 : 15,
    })
  }
  return list
}

function buildSkylineData(
  events: SkylineEvent[],
  filter: 'all' | SkylineCategory,
  includeSample: boolean,
  fallbackStreak: number,
) {
  const liveByDate = new Map<string, SkylineEvent[]>()
  for (const ev of events) {
    if (filter !== 'all' && ev.category !== filter) continue
    const d = new Date(ev.timestamp)
    if (Number.isNaN(d.getTime())) continue
    const iso = d.toISOString().slice(0, 10)
    const existing = liveByDate.get(iso)
    if (existing) {
      existing.push(ev)
    } else {
      liveByDate.set(iso, [ev])
    }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const totalDays = WEEKS * DAYS
  const start = new Date(today)
  start.setDate(today.getDate() - (totalDays - 1))

  const cells: DayCell[] = []
  const monthAnchors: Array<{ week: number; label: string }> = []
  const dowTotals = [0, 0, 0, 0, 0, 0, 0]
  const dowCounts = [0, 0, 0, 0, 0, 0, 0]

  let lastMonth = -1
  let activeDays = 0
  let totalActivities = 0
  let totalPassed = 0
  let totalXp = 0
  let longestStreak = 0
  let runningStreak = 0
  let thisWeekCount = 0
  let lastWeekCount = 0

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const iso = d.toISOString().slice(0, 10)
    const week = Math.floor(i / DAYS)
    const day = i % DAYS
    const dow = d.getDay()
    const isToday = i === totalDays - 1

    const liveEvents = liveByDate.get(iso) ?? []
    let dayEvents: SkylineEvent[] = liveEvents

    if (includeSample && liveEvents.length === 0) {
      const sampleCount = isToday ? Math.max(2, seededWave(week, day)) : seededWave(week, day)
      const generated = synthesizeSampleEvents(iso, week, day, sampleCount)
      dayEvents = filter === 'all' ? generated : generated.filter((e) => e.category === filter)
    }

    const count = dayEvents.length
    const passedCount = dayEvents.filter((e) => e.passed).length
    const xpTotal = dayEvents.reduce((acc, e) => acc + e.xp, 0)

    if (count > 0) {
      activeDays += 1
      totalActivities += count
      totalPassed += passedCount
      totalXp += xpTotal
      runningStreak += 1
      if (runningStreak > longestStreak) longestStreak = runningStreak
    } else {
      runningStreak = 0
    }

    dowTotals[dow] = (dowTotals[dow] ?? 0) + count
    dowCounts[dow] = (dowCounts[dow] ?? 0) + 1

    const daysAgo = totalDays - 1 - i
    if (daysAgo < 7) thisWeekCount += count
    else if (daysAgo < 14) lastWeekCount += count

    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4

    const label = d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })

    cells.push({
      week,
      day,
      dayOfWeek: dow,
      iso,
      label,
      count,
      liveCount: liveEvents.length,
      passedCount,
      xpTotal,
      events: dayEvents,
      level,
      isToday,
    })

    if (day === 0) {
      const m = d.getMonth()
      if (m !== lastMonth) {
        const shortMonth = d.toLocaleDateString(undefined, { month: 'short' })
        monthAnchors.push({ week, label: shortMonth === 'Sep' ? 'Sept' : shortMonth })
        lastMonth = m
      }
    }
  }

  let bestDow = 1
  let bestDowAvg = 0
  for (let d = 0; d < 7; d++) {
    const avg = (dowTotals[d] ?? 0) / Math.max(1, dowCounts[d] ?? 1)
    if (avg > bestDowAvg) {
      bestDowAvg = avg
      bestDow = d
    }
  }

  const currentStreak = includeSample
    ? Math.max(runningStreak, fallbackStreak)
    : Math.max(runningStreak, filter === 'all' ? fallbackStreak : 0)

  const successRate = totalActivities > 0 ? Math.round((totalPassed / totalActivities) * 100) : 0

  let weeklyTrendText = 'Start a session'
  if (thisWeekCount > 0 && lastWeekCount === 0) {
    weeklyTrendText = `${thisWeekCount} ${thisWeekCount === 1 ? 'session' : 'sessions'} this wk`
  } else if (thisWeekCount > 0 && lastWeekCount > 0) {
    const deltaPct = Math.round(((thisWeekCount - lastWeekCount) / lastWeekCount) * 100)
    if (deltaPct > 5) weeklyTrendText = `+${deltaPct}% vs last wk`
    else if (deltaPct < -5) weeklyTrendText = `${deltaPct}% vs last wk`
    else weeklyTrendText = `Steady (${thisWeekCount} this wk)`
  }

  return {
    cells,
    monthAnchors,
    currentStreak,
    longestStreak: Math.max(longestStreak, currentStreak),
    activeDays,
    totalActivities,
    totalXp,
    successRate,
    bestDayName: DAY_NAMES[bestDow] ?? 'Weekdays',
    bestDayAvg: bestDowAvg,
    weeklyTrendText,
    liveEventCount: events.length,
  }
}

export function LearningSkyline({
  events,
  currentStreakDays = 0,
  onJumpToPractice,
}: LearningSkylineProps) {
  const reducedMotion = useReducedMotion()
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)

  const yawRef = useRef(DEFAULT_YAW)
  const targetYawRef = useRef(DEFAULT_YAW)
  const pitchRef = useRef(DEFAULT_PITCH)
  const targetPitchRef = useRef(DEFAULT_PITCH)
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  })
  const projectedRef = useRef<ProjectedBar[]>([])

  const [categoryFilter, setCategoryFilter] = useState<'all' | SkylineCategory>('all')
  const [includeSample, setIncludeSample] = useState(() => events.length < 3)
  const [autoRotate, setAutoRotate] = useState(false)
  const [hovered, setHovered] = useState<{ cell: DayCell; x: number; y: number } | null>(null)
  const [selectedIso, setSelectedIso] = useState<string | null>(null)

  const skyline = useMemo(
    () => buildSkylineData(events, categoryFilter, includeSample, currentStreakDays),
    [events, categoryFilter, includeSample, currentStreakDays],
  )

  const selectedCell = useMemo(() => {
    if (selectedIso) {
      const found = skyline.cells.find((c) => c.iso === selectedIso)
      if (found) return found
    }
    // Default to the most recent active day so the breakdown is immediately useful
    for (let i = skyline.cells.length - 1; i >= 0; i--) {
      const c = skyline.cells[i]
      if (c && c.count > 0) return c
    }
    return skyline.cells[skyline.cells.length - 1] ?? null
  }, [skyline.cells, selectedIso])

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const rect = container.getBoundingClientRect()
    const width = Math.max(320, Math.floor(rect.width))
    const height = Math.max(176, Math.floor(rect.height))
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.save()
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    const yaw = yawRef.current
    const pitch = pitchRef.current
    const cosY = Math.cos(yaw)
    const sinY = Math.sin(yaw)
    const cosP = Math.cos(pitch)
    const sinP = Math.sin(pitch)

    const cellSpacing = Math.min(width / (WEEKS + 6.5), 21.5)
    const barSize = cellSpacing * 0.72
    const halfW = (WEEKS - 1) * 0.5
    const halfD = (DAYS - 1) * 0.5
    const centerX = width * 0.5
    const centerY = height * 0.78
    const maxHeight = Math.min(height * 0.54, 110)

    const project = (wx: number, wy: number, wz: number): [number, number, number] => {
      const rx = wx * cosY - wz * sinY
      const rz = wx * sinY + wz * cosY
      const ry = wy * cosP - rz * sinP
      const depth = wy * sinP + rz * cosP
      return [centerX + rx, centerY - ry, depth]
    }

    const bars: ProjectedBar[] = []
    const halfB = barSize * 0.5

    for (const cell of skyline.cells) {
      const cx = (cell.week - halfW) * cellSpacing
      const cz = (cell.day - halfD) * cellSpacing
      const h =
        cell.count === 0
          ? 2.6
          : Math.min(maxHeight, 12 + Math.pow(cell.count, 1.06) * (maxHeight / 10.5))

      const b00 = project(cx - halfB, 0, cz - halfB)
      const b10 = project(cx + halfB, 0, cz - halfB)
      const b11 = project(cx + halfB, 0, cz + halfB)
      const b01 = project(cx - halfB, 0, cz + halfB)

      const t00 = project(cx - halfB, h, cz - halfB)
      const t10 = project(cx + halfB, h, cz - halfB)
      const t11 = project(cx + halfB, h, cz + halfB)
      const t01 = project(cx - halfB, h, cz + halfB)

      const [, , centerDepth] = project(cx, h * 0.2, cz)
      const [topCx, topCy] = project(cx, h, cz)

      const frontLeft =
        sinY >= 0
          ? ([
              [t00[0], t00[1]],
              [t01[0], t01[1]],
              [b01[0], b01[1]],
              [b00[0], b00[1]],
            ] as Array<[number, number]>)
          : ([
              [t10[0], t10[1]],
              [t11[0], t11[1]],
              [b11[0], b11[1]],
              [b10[0], b10[1]],
            ] as Array<[number, number]>)

      const frontFace =
        cosY >= 0
          ? ([
              [t01[0], t01[1]],
              [t11[0], t11[1]],
              [b11[0], b11[1]],
              [b01[0], b01[1]],
            ] as Array<[number, number]>)
          : ([
              [t00[0], t00[1]],
              [t10[0], t10[1]],
              [b10[0], b10[1]],
              [b00[0], b00[1]],
            ] as Array<[number, number]>)

      bars.push({
        cell,
        depth: centerDepth,
        screenX: topCx,
        screenY: topCy,
        topPoly: [
          [t00[0], t00[1]],
          [t10[0], t10[1]],
          [t11[0], t11[1]],
          [t01[0], t01[1]],
        ],
        leftPoly: frontFace,
        rightPoly: frontLeft,
      })
    }

    bars.sort((a, b) => a.depth - b.depth)
    projectedRef.current = bars

    const fillPoly = (pts: Array<[number, number]>, fill: string, stroke?: string, lineWidth = 1.25) => {
      const first = pts[0]
      if (!first) return
      ctx.beginPath()
      ctx.moveTo(first[0], first[1])
      for (let i = 1; i < pts.length; i++) {
        const pt = pts[i]
        if (pt) ctx.lineTo(pt[0], pt[1])
      }
      ctx.closePath()
      ctx.fillStyle = fill
      ctx.fill()
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = lineWidth
        ctx.stroke()
      }
    }

    for (const bar of bars) {
      const palette = bar.cell.isToday ? TODAY_COLORS : LEVEL_COLORS[bar.cell.level]
      const isHovered = hovered?.cell.iso === bar.cell.iso
      const isSelected = selectedCell?.iso === bar.cell.iso
      fillPoly(bar.rightPoly, palette.right)
      fillPoly(bar.leftPoly, palette.left)
      fillPoly(
        bar.topPoly,
        palette.top,
        isSelected ? '#111111' : bar.cell.isToday || isHovered ? '#30251d' : undefined,
        isSelected ? 2 : 1.25,
      )
    }

    ctx.font = '600 11px Inter, system-ui, sans-serif'
    ctx.fillStyle = '#5c473a'
    ctx.textAlign = 'center'
    const labelZ = (halfD + 1.8) * cellSpacing
    for (const anchor of skyline.monthAnchors) {
      const lx = (anchor.week - halfW + 1.5) * cellSpacing
      const [sx, sy] = project(lx, 0, labelZ)
      if (sx > 20 && sx < width - 20) {
        ctx.fillText(anchor.label, sx, Math.min(height - 10, sy + 6))
      }
    }

    ctx.restore()
  }, [skyline, hovered, selectedCell])

  useEffect(() => {
    let rafId = 0
    let autoPhase = 0
    const tick = () => {
      if (autoRotate && !reducedMotion && !dragRef.current.active) {
        autoPhase += 0.012
        targetYawRef.current = DEFAULT_YAW + Math.sin(autoPhase) * 0.42
      }
      yawRef.current += (targetYawRef.current - yawRef.current) * 0.14
      pitchRef.current += (targetPitchRef.current - pitchRef.current) * 0.14
      drawScene()
      rafId = window.requestAnimationFrame(tick)
    }
    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [autoRotate, reducedMotion, drawScene])

  useEffect(() => {
    const onResize = () => drawScene()
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [drawScene])

  const hitTestBar = (x: number, y: number): ProjectedBar | null => {
    let closest: ProjectedBar | null = null
    let minDist = 18
    for (let i = projectedRef.current.length - 1; i >= 0; i--) {
      const bar = projectedRef.current[i]
      if (!bar) continue
      const dist = Math.hypot(bar.screenX - x, bar.screenY - y)
      if (dist < minDist) {
        minDist = dist
        closest = bar
      }
    }
    return closest
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top

    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.lastX
      const dy = e.clientY - dragRef.current.lastY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true
      dragRef.current.lastX = e.clientX
      dragRef.current.lastY = e.clientY
      targetYawRef.current = Math.max(-0.85, Math.min(0.85, targetYawRef.current + dx * 0.0055))
      targetPitchRef.current = Math.max(0.28, Math.min(0.92, targetPitchRef.current + dy * 0.004))
      setHovered(null)
      return
    }

    const closest = hitTestBar(x, y)
    if (closest) {
      const clampedX = Math.min(Math.max(closest.screenX, 84), Math.max(84, rect.width - 84))
      setHovered({ cell: closest.cell, x: clampedX, y: Math.max(12, closest.screenY - 52) })
    } else if (hovered) {
      setHovered(null)
    }
  }

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved
    dragRef.current.active = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    if (wasClick && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect()
      const hit = hitTestBar(e.clientX - rect.left, e.clientY - rect.top)
      if (hit) {
        setSelectedIso(hit.cell.iso)
      }
    }
  }

  const nudgeYaw = (delta: number) => {
    setAutoRotate(false)
    targetYawRef.current = Math.max(-0.85, Math.min(0.85, targetYawRef.current + delta))
  }

  const resetView = () => {
    setAutoRotate(false)
    targetYawRef.current = DEFAULT_YAW
    targetPitchRef.current = DEFAULT_PITCH
  }

  return (
    <section className="dash-card dash-skyline-card" aria-label="Your learning skyline">
      <div className="dash-skyline-head">
        <div className="dash-skyline-title-group">
          <div className="dash-skyline-eyebrow-row">
            <span className="dash-skyline-eyebrow">Streak City · Last 12 months</span>
            <button
              type="button"
              className="dash-skyline-pill dash-skyline-mode-btn"
              onClick={() => setIncludeSample((v) => !v)}
              title="Toggle between live-only activity and sample preview"
            >
              {includeSample
                ? `Sample + Live (${skyline.liveEventCount} live)`
                : `Live Activity Only (${skyline.liveEventCount})`}
            </button>
          </div>
          <h2 className="dash-skyline-title">Your learning skyline</h2>
          <p className="dash-skyline-sub">
            Taller towers show more activity. Drag to rotate or click any tower.
          </p>
        </div>

        <div className="dash-skyline-metrics">
          <div className="dash-skyline-metric">
            <span className="dash-skyline-metric-label">Current streak</span>
            <span className="dash-skyline-metric-val">{skyline.currentStreak} days</span>
          </div>
          <div className="dash-skyline-metric">
            <span className="dash-skyline-metric-label">Longest streak</span>
            <span className="dash-skyline-metric-val">{skyline.longestStreak} days</span>
          </div>
          <div className="dash-skyline-metric">
            <span className="dash-skyline-metric-label">Active days</span>
            <span className="dash-skyline-metric-val">{skyline.activeDays}</span>
          </div>
          <div className="dash-skyline-metric">
            <span className="dash-skyline-metric-label">Success rate</span>
            <span className="dash-skyline-metric-val">{skyline.successRate}%</span>
          </div>
        </div>
      </div>

      {/* Category Filter Pills + Plain-English Insights */}
      <div className="dash-skyline-toolbar">
        <div className="dash-skyline-filters" role="tablist" aria-label="Filter skyline by category">
          {(Object.keys(CATEGORY_LABELS) as Array<'all' | SkylineCategory>).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={categoryFilter === key}
              className="dash-skyline-filter-btn"
              data-active={categoryFilter === key}
              onClick={() => setCategoryFilter(key)}
            >
              {CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>

        <div className="dash-skyline-insights">
          <span className="dash-skyline-insight">
            <TrendingUp size={13} strokeWidth={2.2} />
            <span>{skyline.weeklyTrendText}</span>
          </span>
          {skyline.totalActivities > 0 && (
            <span className="dash-skyline-insight">
              <Flame size={13} strokeWidth={2.2} />
              <span>Peak: {skyline.bestDayName}</span>
            </span>
          )}
          <span className="dash-skyline-insight">
            <Sparkles size={13} strokeWidth={2.2} />
            <span>{skyline.totalXp.toLocaleString()} XP</span>
          </span>
        </div>
      </div>

      {/* 3D Interactive Stage */}
      <div className="dash-skyline-stage" ref={containerRef}>
        <canvas
          ref={canvasRef}
          className="dash-skyline-canvas"
          role="img"
          aria-label={`3D learning skyline showing ${skyline.totalActivities} activities across ${skyline.activeDays} active days over the last 12 months`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            dragRef.current.active = false
            setHovered(null)
          }}
        />
        {hovered && (
          <div
            className="dash-skyline-tooltip"
            style={{
              left: `${hovered.x}px`,
              top: `${hovered.y}px`,
            }}
          >
            <strong>{hovered.cell.label}</strong>
            <span>
              {hovered.cell.count} {hovered.cell.count === 1 ? 'activity' : 'activities'}
              {hovered.cell.count > 0 ? ` · +${hovered.cell.xpTotal} XP` : ''}
              {hovered.cell.isToday ? ' · Today' : ''}
            </span>
          </div>
        )}
      </div>

      {/* Legend + Controls */}
      <div className="dash-skyline-foot">
        <div className="dash-skyline-legend">
          <span>Less</span>
          <span className="dash-skyline-swatch" style={{ background: '#e7d7cb' }} />
          <span className="dash-skyline-swatch" style={{ background: '#f0b882' }} />
          <span className="dash-skyline-swatch" style={{ background: '#f2826c' }} />
          <span className="dash-skyline-swatch" style={{ background: '#dc4539' }} />
          <span className="dash-skyline-swatch" style={{ background: '#b82a20' }} />
          <span>More</span>
          <span className="dash-skyline-swatch dash-skyline-swatch-today" />
          <span>Today</span>
        </div>

        <div className="dash-skyline-controls">
          <button
            type="button"
            className="dash-skyline-ctrl-btn"
            onClick={() => nudgeYaw(-0.18)}
            aria-label="Rotate skyline left"
          >
            <ArrowLeft size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="dash-skyline-ctrl-btn"
            onClick={() => nudgeYaw(0.18)}
            aria-label="Rotate skyline right"
          >
            <ArrowRight size={14} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="dash-skyline-ctrl-btn dash-skyline-ctrl-text"
            data-active={autoRotate}
            onClick={() => setAutoRotate((v) => !v)}
          >
            Auto-rotate
          </button>
          <button
            type="button"
            className="dash-skyline-ctrl-btn dash-skyline-ctrl-text"
            onClick={resetView}
          >
            Reset view
          </button>
        </div>
      </div>

      {/* Interactive Day Performance Inspector */}
      {selectedCell && (
        <div className="dash-skyline-inspector" aria-live="polite">
          <div className="dash-skyline-inspector-head">
            <div className="dash-skyline-inspector-date">
              <Calendar size={15} strokeWidth={2.2} />
              <strong>{selectedCell.label}</strong>
              {selectedCell.isToday && <span className="dash-badge dash-badge-amber">Today</span>}
              {selectedCell.liveCount > 0 && (
                <span className="dash-badge dash-badge-mint">{selectedCell.liveCount} live</span>
              )}
            </div>
            <div className="dash-skyline-inspector-stats">
              <span>
                {selectedCell.count} {selectedCell.count === 1 ? 'session' : 'sessions'}
              </span>
              {selectedCell.count > 0 && (
                <>
                  <span>·</span>
                  <span>
                    {Math.round((selectedCell.passedCount / selectedCell.count) * 100)}% passed
                  </span>
                  <span>·</span>
                  <span className="dash-mono">+{selectedCell.xpTotal} XP</span>
                </>
              )}
            </div>
          </div>

          {selectedCell.events.length > 0 ? (
            <div className="dash-skyline-event-list">
              {selectedCell.events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="dash-skyline-event-row">
                  <div className="dash-skyline-event-left">
                    <span className={`dash-badge ${CATEGORY_BADGE_CLASS[ev.category]}`}>
                      {CATEGORY_LABELS[ev.category]}
                    </span>
                    <span className="dash-skyline-event-title">{ev.title}</span>
                  </div>
                  <div className="dash-skyline-event-right">
                    <span className="dash-skyline-event-detail">
                      {ev.passed && <CheckCircle2 size={13} strokeWidth={2.2} />}
                      <span>{ev.detail}</span>
                    </span>
                    <span className="dash-mono dash-skyline-event-xp">+{ev.xp} XP</span>
                  </div>
                </div>
              ))}
              {selectedCell.events.length > 4 && (
                <p className="dash-skyline-more">
                  +{selectedCell.events.length - 4} more sessions recorded on this day
                </p>
              )}
            </div>
          ) : (
            <div className="dash-skyline-empty-day">
              <span>No practice sessions recorded on this day.</span>
              {onJumpToPractice && (
                <button
                  type="button"
                  className="dash-btn-secondary dash-btn-sm"
                  onClick={onJumpToPractice}
                >
                  Start a lab session
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}
