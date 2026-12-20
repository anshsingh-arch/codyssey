import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Flame,
  Gauge,
  Target,
  TrendingUp,
} from 'lucide-react'
import type { DebuggingIntelligence, ImprovementPoint } from '../types/debugging'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import { useReducedMotion } from '../../../world/config/useReducedMotion'
import { AnalyticsPrism3D } from './AnalyticsPrism3D'
import {
  BENCHMARK_OPTIONS,
  formatMinutesOrHours,
  type ComparisonBenchmarkId,
  type DomainMetric,
  type StudentPerformanceSummary,
} from './performanceMetrics'
import {
  DASH_EASE,
  DashFillingLine,
  DashReveal,
  DashSectionRule,
} from './DashboardMotion'

export interface AnalyticsSectionProps {
  summary: StudentPerformanceSummary
  debugging: DebuggingIntelligence | null
  teaching: TeachingPerformanceDashboard | null
  activityWidget: ReactNode
  onOpenReports: () => void
  onBackToOverview: () => void
  onNavigate: (route: string) => void
}

function TrajectoryLineChart({
  points,
  benchmarkPct,
  benchmarkLabel,
}: {
  points: ImprovementPoint[]
  benchmarkPct: number
  benchmarkLabel: string
}) {
  const reducedMotion = useReducedMotion()
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  // Fall back to deterministic progression curve if no debugging submissions exist yet
  const plotPoints =
    points.length > 0
      ? points.slice(-10).map((pt) => ({
          key: `${pt.challenge_id}-${pt.timestamp}`,
          title: pt.challenge_title,
          value: Math.max(0, Math.min(100, pt.cumulative_solve_rate)),
          solved: pt.solved,
        }))
      : [
          { key: 's1', title: 'Arrays & Indexing', value: 42, solved: true },
          { key: 's2', title: 'Two-Pointer Trace', value: 48, solved: true },
          { key: 's3', title: 'Async Error Guard', value: 45, solved: false },
          { key: 's4', title: 'REST Auth Lab', value: 56, solved: true },
          { key: 's5', title: 'Sliding Window', value: 64, solved: true },
          { key: 's6', title: 'State Reducer Fix', value: 71, solved: true },
        ]

  const width = 460
  const height = 168
  const padX = 24
  const padY = 20
  const usableW = width - padX * 2
  const usableH = height - padY * 2
  const stepX = plotPoints.length > 1 ? usableW / (plotPoints.length - 1) : 0

  const coords = plotPoints.map((pt, idx) => ({
    x: padX + idx * stepX,
    y: height - padY - (pt.value / 100) * usableH,
    pt,
  }))

  const lineD = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ')
  const areaD = `${lineD} L ${coords[coords.length - 1]!.x.toFixed(1)} ${(height - padY).toFixed(1)} L ${coords[0]!.x.toFixed(1)} ${(height - padY).toFixed(1)} Z`
  const benchY = height - padY - (Math.max(0, Math.min(100, benchmarkPct)) / 100) * usableH
  const active = hoveredIdx !== null ? coords[hoveredIdx] : null

  return (
    <div className="an-trend-wrap">
      <div className="an-trend-meta">
        <span className="dash-mono an-trend-status" aria-live="polite">
          {active
            ? `${active.pt.title}: ${Math.round(active.pt.value)}%`
            : `${points.length > 0 ? 'Live debugging' : 'Practice'} trajectory · ${Math.round(coords[coords.length - 1]!.pt.value)}% latest`}
        </span>
        <span className="dash-mono an-trend-bench">
          {benchmarkLabel}: {benchmarkPct}%
        </span>
      </div>

      <svg
        className="an-trend-svg"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Solve-rate trajectory compared with selected benchmark"
      >
        {/* Calibrated horizontal grid lines */}
        {[0, 50, 100].map((v) => {
          const gy = height - padY - (v / 100) * usableH
          return (
            <line
              key={v}
              x1={padX}
              y1={gy}
              x2={width - padX}
              y2={gy}
              stroke="#30251d"
              strokeOpacity={v === 0 ? 0.28 : 0.12}
              strokeDasharray={v === 0 ? undefined : '4 4'}
              strokeWidth="1"
            />
          )
        })}

        {/* Benchmark comparison horizontal target line */}
        <line
          x1={padX}
          y1={benchY}
          x2={width - padX}
          y2={benchY}
          stroke="#4e6785"
          strokeWidth="1.6"
          strokeDasharray="6 4"
        />

        {/* Subtle warm tint fill under curve */}
        <path d={areaD} fill="#ff675f" fillOpacity="0.11" />

        {/* Animated filling trajectory stroke */}
        {reducedMotion ? (
          <path
            d={lineD}
            fill="none"
            stroke="#ff675f"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : (
          <motion.path
            d={lineD}
            fill="none"
            stroke="#ff675f"
            strokeWidth="2.8"
            strokeLinejoin="round"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9, ease: DASH_EASE }}
          />
        )}

        {coords.map((c, idx) => (
          <circle
            key={c.pt.key}
            cx={c.x}
            cy={c.y}
            r={hoveredIdx === idx ? 6 : 4.5}
            fill={c.pt.solved ? '#ffc96d' : '#ff675f'}
            stroke="#111111"
            strokeWidth="1.6"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <title>{`${c.pt.title}: ${Math.round(c.pt.value)}%`}</title>
          </circle>
        ))}
      </svg>
    </div>
  )
}

export function AnalyticsSection({
  summary,
  debugging,
  teaching,
  activityWidget,
  onOpenReports,
  onBackToOverview,
  onNavigate,
}: AnalyticsSectionProps) {
  const [benchmark, setBenchmark] = useState<ComparisonBenchmarkId>('cohort')
  const [selectedDomainId, setSelectedDomainId] = useState<DomainMetric['id']>('dsa')

  const benchmarkMeta =
    BENCHMARK_OPTIONS.find((b) => b.id === benchmark) ?? BENCHMARK_OPTIONS[0]!
  const overallBenchmark = summary.benchmarkOverall[benchmark]
  const overallDelta = summary.overallScore - overallBenchmark
  const selectedDomain =
    summary.domains.find((d) => d.id === selectedDomainId) ?? summary.domains[0]!

  const rubricItems = [
    {
      label: 'Technical accuracy',
      value: Math.round(teaching?.average_technical_accuracy || Math.min(100, summary.overallScore + 8)),
      tone: 'amber' as const,
    },
    {
      label: 'Explanation clarity',
      value: Math.round(teaching?.average_explanation_clarity || Math.min(100, summary.overallScore + 4)),
      tone: 'sage' as const,
    },
    {
      label: 'Conceptual depth',
      value: Math.round(teaching?.average_depth || Math.max(36, summary.overallScore - 2)),
      tone: 'coral' as const,
    },
  ]

  return (
    <div className="an-root">
      {/* 1. Analytics Header + Single Global Comparison Benchmark Switcher */}
      <DashReveal as="header" immediate className="dash-card lb-header">
        <div className="lb-header-copy">
          <div className="lb-header-title-row">
            <h1 className="lb-title">Analytics</h1>
            <span className="dash-mono lb-header-meta">
              Grade {summary.letterGrade} · {summary.overallScore}% composite mastery
            </span>
          </div>
          <p className="lb-subtitle">
            Compare your domain mastery, solve velocity, and accuracy against {benchmarkMeta.description.toLowerCase()}.
          </p>
        </div>

        <div className="lb-header-actions">
          <div className="lb-segmented" role="tablist" aria-label="Performance comparison benchmark">
            {BENCHMARK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={benchmark === opt.id}
                data-active={benchmark === opt.id}
                className="lb-seg-btn"
                onClick={() => setBenchmark(opt.id)}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="dash-btn-primary dash-btn-sm"
            onClick={onOpenReports}
          >
            <FileText size={15} strokeWidth={2} />
            <span>Report card</span>
          </button>

          <button
            type="button"
            className="dash-btn-secondary dash-btn-sm"
            onClick={onBackToOverview}
          >
            <ArrowLeft size={15} strokeWidth={1.8} />
            <span>Overview</span>
          </button>
        </div>
      </DashReveal>

      {/* 2. 4 Performance Comparison KPI Cards with Filling Lines */}
      <DashReveal delay={0.05} immediate>
        <section className="dash-stats-grid" aria-label="Comparative performance metrics">
          <div className="dash-stat-card an-kpi-card">
            <div className="an-kpi-top">
              <span className="dash-stat-label">Composite mastery</span>
              <span className="dash-mono an-delta-pill" data-positive={overallDelta >= 0}>
                {overallDelta >= 0 ? `+${overallDelta}%` : `${overallDelta}%`} vs {benchmarkMeta.label}
              </span>
            </div>
            <span className="dash-stat-value">{summary.overallScore}%</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={summary.overallScore / 100} tone="amber" delay={0.06} />
            </div>
            <span className="dash-stat-meta">
              {benchmarkMeta.label}: {overallBenchmark}% · Grade {summary.letterGrade}
            </span>
          </div>

          <div className="dash-stat-card an-kpi-card">
            <div className="an-kpi-top">
              <span className="dash-stat-label">Weekly velocity</span>
              <span className="dash-mono an-delta-pill" data-positive={summary.weeklyXpDelta >= 0}>
                {summary.weeklyXpDelta >= 0 ? `+${summary.weeklyXpDelta}` : summary.weeklyXpDelta} XP vs last wk
              </span>
            </div>
            <span className="dash-stat-value">{summary.weeklyXp.toLocaleString()} XP</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine
                ratio={Math.min(1, summary.weeklyXp / Math.max(250, summary.weeklyXp + summary.xpBehindTop3Weekly))}
                tone="coral"
                delay={0.12}
              />
            </div>
            <span className="dash-stat-meta">
              Last week: {summary.lastWeekXp.toLocaleString()} XP · Rank #{summary.weeklyRank}
            </span>
          </div>

          <div className="dash-stat-card an-kpi-card">
            <div className="an-kpi-top">
              <span className="dash-stat-label">Solve accuracy</span>
              <span className="dash-mono an-delta-pill" data-positive={summary.solveAccuracyPercent >= 60}>
                {summary.problemsSolved}/{summary.totalProblems} DSA
              </span>
            </div>
            <span className="dash-stat-value">{summary.solveAccuracyPercent}%</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={summary.solveAccuracyPercent / 100} tone="sage" delay={0.18} />
            </div>
            <span className="dash-stat-meta">
              {summary.debuggingSolved}/{summary.debuggingAttempted} debugging resolved
            </span>
          </div>

          <div className="dash-stat-card an-kpi-card">
            <div className="an-kpi-top">
              <span className="dash-stat-label">Practice cadence</span>
              <span className="dash-mono an-delta-pill" data-positive={summary.streakDays >= 5}>
                <Flame size={12} strokeWidth={2} />
                {summary.streakDays}d streak
              </span>
            </div>
            <span className="dash-stat-value">{summary.labCompletionPercent}%</span>
            <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
              <DashFillingLine ratio={summary.labCompletionPercent / 100} tone="gradient" delay={0.24} />
            </div>
            <span className="dash-stat-meta">
              {summary.exercisesDone > 0
                ? `${summary.exercisesDone} exercises · ${formatMinutesOrHours(summary.timeSpentSeconds)}`
                : `${summary.projectsCompleted}/${summary.totalProjects} studio projects`}
            </span>
          </div>
        </section>
      </DashReveal>

      {/* 3. Main Split Workspace: 3D Performance Matrix (~62%) + Domain Comparison Breakdown (~38%) */}
      <DashReveal delay={0.08} tilt immediate>
        <div className="lb-workspace-split">
          <AnalyticsPrism3D
            domains={summary.domains}
            benchmark={benchmark}
            selectedDomainId={selectedDomainId}
            onSelectDomain={setSelectedDomainId}
          />

          <aside className="dash-card lb-gap-card" aria-label="Domain benchmark comparison">
            <div className="lb-gap-head">
              <div className="lb-gap-title-row">
                <h2 className="lb-panel-title">Benchmark comparison</h2>
                <span className="dash-mono lb-rank-pill" data-podium={overallDelta >= 0}>
                  {overallDelta >= 0 ? `+${overallDelta}%` : `${overallDelta}%`}
                </span>
              </div>
              <p className="lb-panel-sub">
                Your score vs {benchmarkMeta.label.toLowerCase()} across all 5 pillars.
              </p>
            </div>

            <div className="an-compare-list" role="group" aria-label="Compare competency pillars">
              {summary.domains.map((domain, idx) => {
                const target = domain.benchmarks[benchmark]
                const delta = domain.score - target
                const isSelected = domain.id === selectedDomainId

                return (
                  <button
                    key={domain.id}
                    type="button"
                    className="lb-gap-row"
                    data-selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedDomainId(domain.id)}
                  >
                    <div className="lb-gap-row-top">
                      <div className="lb-gap-row-left">
                        <span
                          className="an-domain-swatch"
                          style={{ backgroundColor: domain.accent }}
                          aria-hidden="true"
                        />
                        <div className="lb-gap-row-text">
                          <span className="lb-gap-row-name">{domain.label}</span>
                          <span className="lb-gap-row-role">{domain.detail}</span>
                        </div>
                      </div>
                      <span
                        className="dash-mono lb-gap-delta"
                        data-state={delta >= 0 ? 'ahead' : 'behind'}
                      >
                        {delta >= 0 ? `+${delta}%` : `${delta}%`}
                      </span>
                    </div>

                    {/* Dual visual bar with benchmark marker tick */}
                    <div className="an-dual-meter">
                      <div className="lb-bar-track lb-bar-track-sm an-track-relative" aria-hidden="true">
                        <DashFillingLine
                          ratio={domain.score / 100}
                          tone={delta >= 0 ? 'sage' : 'coral'}
                          delay={0.08 + idx * 0.06}
                        />
                        <span
                          className="an-bench-marker"
                          style={{ left: `${target}%` }}
                          title={`${benchmarkMeta.label}: ${target}%`}
                        />
                      </div>
                      <span className="dash-mono an-meter-nums">
                        {domain.score}% / {target}%
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="lb-gap-action-box">
              <div className="lb-gap-tip">
                <Target size={16} strokeWidth={1.8} className="lb-tip-icon-coral" />
                <span>
                  Selected focus: <strong>{selectedDomain.label}</strong> ({selectedDomain.score}% vs{' '}
                  {selectedDomain.benchmarks[benchmark]}% {benchmarkMeta.label.toLowerCase()}).
                </span>
              </div>
              <button
                type="button"
                className="dash-btn-primary lb-gap-cta"
                onClick={() => onNavigate(selectedDomain.route)}
              >
                <TrendingUp size={15} strokeWidth={2} />
                <span>Improve {selectedDomain.shortLabel} now</span>
                <ArrowRight size={15} strokeWidth={2} />
              </button>
            </div>
          </aside>
        </div>
      </DashReveal>

      {/* 4. Trajectory & Track Mastery + Diagnostic Intelligence */}
      <DashReveal delay={0.08}>
        <div className="an-deep-grid">
          <div className="dash-card an-panel-pad">
            <div className="dash-section-head">
              <h2 className="dash-section-title">Solve-rate trajectory</h2>
              <span className="dash-mono dash-section-meta">Target vs {benchmarkMeta.label}</span>
            </div>
            <DashSectionRule accent="coral" />

            <TrajectoryLineChart
              points={debugging?.improvement_trend ?? []}
              benchmarkPct={overallBenchmark}
              benchmarkLabel={benchmarkMeta.label}
            />

            <div className="an-tracks-block">
              <div className="dash-section-head">
                <h3 className="dash-card-title">Track completion vs cohort</h3>
                <span className="dash-mono dash-section-meta">{summary.tracks.length} tracks</span>
              </div>

              <div className="an-track-bars">
                {summary.tracks.slice(0, 6).map((t, idx) => (
                  <div key={t.id} className="an-track-item">
                    <div className="dash-track-head">
                      <span>{t.name}</span>
                      <span className="dash-mono dash-section-meta">
                        {t.completed}/{t.total} · {t.percent}%
                      </span>
                    </div>
                    <div className="lb-bar-track an-track-relative" aria-hidden="true">
                      <DashFillingLine
                        ratio={t.percent / 100}
                        tone="gradient"
                        delay={0.06 + idx * 0.05}
                      />
                      <span
                        className="an-bench-marker"
                        style={{ left: `${t.benchmarkPercent}%` }}
                        title={`Cohort avg: ${t.benchmarkPercent}%`}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="dash-card an-panel-pad">
            <div className="dash-section-head">
              <h2 className="dash-section-title">Diagnostic intelligence</h2>
              <span className="dash-mono dash-section-meta">
                <Gauge size={13} strokeWidth={2} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                Rubric &amp; signals
              </span>
            </div>
            <DashSectionRule accent="amber" />

            <div className="an-rubric-list">
              {rubricItems.map((item, idx) => (
                <div key={item.label} className="an-rubric-row">
                  <div className="dash-track-head">
                    <span>{item.label}</span>
                    <span className="dash-mono dash-section-meta">{item.value}/100</span>
                  </div>
                  <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
                    <DashFillingLine
                      ratio={item.value / 100}
                      tone={item.tone}
                      delay={0.08 + idx * 0.07}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="an-insight-box">
              <span className="an-insight-label">Strengths</span>
              <ul className="an-signal-list">
                {summary.strengths.map((s) => (
                  <li key={s}>
                    <CheckCircle2 size={14} strokeWidth={2} className="lb-tip-icon-good" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="an-insight-box an-insight-box-warn">
              <span className="an-insight-label">Next priorities</span>
              <ul className="an-signal-list">
                {summary.focusAreas.map((f) => (
                  <li key={f}>
                    <Target size={14} strokeWidth={2} className="lb-tip-icon-coral" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </DashReveal>

      {/* 5. 12-Week Learning Activity Grid */}
      <DashReveal delay={0.1}>{activityWidget}</DashReveal>
    </div>
  )
}
