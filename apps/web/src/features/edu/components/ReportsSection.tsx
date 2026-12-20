import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  Download,
  FileCheck2,
  Printer,
  ShieldCheck,
  Target,
} from 'lucide-react'
import { CodysseyLogo } from '../../../components/CodysseyLogo'
import type { AchievementItem } from '../types/api'
import type { DevLabDashboard } from '../types/devlabs'
import type { TeachingPerformanceDashboard } from '../types/reverseClassroom'
import type { DebuggingIntelligence } from '../types/debugging'
import {
  BENCHMARK_OPTIONS,
  formatMinutesOrHours,
  type ComparisonBenchmarkId,
  type DomainMetric,
  type StudentPerformanceSummary,
} from './performanceMetrics'
import { ReportCore3D } from './ReportCore3D'
import { downloadCodysseyReportCardPdf, type ReportScope } from './reportCardPdf'
import {
  DashFillingLine,
  DashReveal,
  DashSectionRule,
} from './DashboardMotion'

export interface ReportsSectionProps {
  summary: StudentPerformanceSummary
  devlabs: DevLabDashboard | null
  teaching: TeachingPerformanceDashboard | null
  debugging: DebuggingIntelligence | null
  achievements: AchievementItem[]
  latestTeachingDate: string | null
  latestDebugDate: string | null
  onOpenAnalytics: () => void
  onBackToOverview: () => void
  onNavigate: (route: string) => void
}

const SCOPE_OPTIONS: Array<{ id: ReportScope; label: string }> = [
  { id: 'full', label: 'Full report' },
  { id: 'weekly', label: 'Weekly digest' },
  { id: 'mastery', label: 'Mastery & rubrics' },
]

export function ReportsSection({
  summary,
  devlabs,
  teaching,
  debugging,
  achievements,
  latestTeachingDate,
  latestDebugDate,
  onOpenAnalytics,
  onBackToOverview,
  onNavigate,
}: ReportsSectionProps) {
  const [scope, setScope] = useState<ReportScope>('full')
  const [benchmark, setBenchmark] = useState<ComparisonBenchmarkId>('cohort')
  const [selectedDomainId, setSelectedDomainId] = useState<DomainMetric['id']>('dsa')
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null)

  const benchmarkLabel =
    BENCHMARK_OPTIONS.find((b) => b.id === benchmark)?.label ?? 'Cohort avg'
  const unlockedAchievements = achievements.filter((a) => a.unlocked)
  const overallBenchmark = summary.benchmarkOverall[benchmark]
  const overallDelta = summary.overallScore - overallBenchmark

  const handleDownloadPdf = () => {
    const filename = downloadCodysseyReportCardPdf(summary, achievements, {
      scope,
      benchmark,
    })
    setDownloadedFile(filename)
    window.setTimeout(() => {
      setDownloadedFile((prev) => (prev === filename ? null : prev))
    }, 3200)
  }

  return (
    <div className="rp-root">
      {/* 1. Reports Header + Scope Switcher + Primary Download PDF CTA */}
      <DashReveal as="header" immediate className="dash-card lb-header">
        <div className="lb-header-copy">
          <div className="lb-header-title-row">
            <h1 className="lb-title">Reports &amp; Report Card</h1>
            <span className="dash-mono lb-header-meta">
              {summary.verificationId} · {summary.issuedDate}
            </span>
          </div>
          <p className="lb-subtitle">
            Review your full summary report, compare against cohort benchmarks, and download an official Codyssey PDF report card.
          </p>
        </div>

        <div className="lb-header-actions">
          <div className="lb-segmented" role="tablist" aria-label="Report card scope">
            {SCOPE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={scope === opt.id}
                data-active={scope === opt.id}
                className="lb-seg-btn"
                onClick={() => setScope(opt.id)}
              >
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="dash-btn-primary"
            onClick={handleDownloadPdf}
          >
            {downloadedFile ? (
              <>
                <Check size={16} strokeWidth={2.2} />
                <span>PDF downloaded</span>
              </>
            ) : (
              <>
                <Download size={16} strokeWidth={2} />
                <span>Download PDF</span>
              </>
            )}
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

      {downloadedFile && (
        <div className="rp-download-toast" role="status">
          <FileCheck2 size={16} strokeWidth={2} />
          <span>
            Saved official Codyssey report card as <strong className="dash-mono">{downloadedFile}</strong>.
          </span>
        </div>
      )}

      {/* 2. Top Split: Interactive 3D Mastery Seal (~44%) + Executive Performance Comparison (~56%) */}
      <DashReveal delay={0.06} tilt immediate>
        <div className="rp-hero-split">
          <ReportCore3D
            letterGrade={summary.letterGrade}
            overallScore={summary.overallScore}
            domains={summary.domains}
            selectedDomainId={selectedDomainId}
            onSelectDomain={setSelectedDomainId}
          />

          <div className="dash-card rp-exec-card">
            <div className="rp-exec-head">
              <div>
                <h2 className="lb-panel-title">Executive summary</h2>
                <p className="lb-panel-sub">{summary.gradeSummary}</p>
              </div>
              <div className="lb-rankings-filter" role="group" aria-label="Report comparison benchmark">
                {BENCHMARK_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className="lb-rankings-filter-btn"
                    data-active={benchmark === opt.id}
                    onClick={() => setBenchmark(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rp-exec-metrics">
              <div className="rp-exec-tile">
                <span className="rp-exec-label">Composite score</span>
                <strong className="dash-mono rp-exec-val">{summary.overallScore}%</strong>
                <span className="dash-mono rp-exec-delta" data-positive={overallDelta >= 0}>
                  {overallDelta >= 0 ? `+${overallDelta}%` : `${overallDelta}%`} vs {benchmarkLabel}
                </span>
              </div>
              <div className="rp-exec-tile">
                <span className="rp-exec-label">Cohort rank</span>
                <strong className="dash-mono rp-exec-val">
                  #{summary.overallRank}/{summary.totalLearners}
                </strong>
                <span className="dash-mono rp-exec-meta">
                  Weekly #{summary.weeklyRank} ({summary.weeklyXp} XP)
                </span>
              </div>
              <div className="rp-exec-tile">
                <span className="rp-exec-label">Verified mastery</span>
                <strong className="dash-mono rp-exec-val">Grade {summary.letterGrade}</strong>
                <span className="dash-mono rp-exec-meta">
                  {unlockedAchievements.length}/{Math.max(achievements.length, 3)} badges
                </span>
              </div>
            </div>

            <div className="rp-exec-compare-bars">
              {summary.domains.map((d, idx) => {
                const target = d.benchmarks[benchmark]
                const delta = d.score - target
                return (
                  <div
                    key={d.id}
                    className="rp-exec-bar-row"
                    data-selected={d.id === selectedDomainId}
                    onClick={() => setSelectedDomainId(d.id)}
                  >
                    <div className="rp-exec-bar-head">
                      <span className="rp-exec-bar-name">{d.label}</span>
                      <span className="dash-mono rp-exec-bar-nums">
                        {d.score}% <span className="rp-exec-muted">vs {target}%</span>{' '}
                        <strong className="rp-exec-delta" data-positive={delta >= 0}>
                          ({delta >= 0 ? `+${delta}%` : `${delta}%`})
                        </strong>
                      </span>
                    </div>
                    <div className="lb-bar-track lb-bar-track-sm an-track-relative" aria-hidden="true">
                      <DashFillingLine
                        ratio={d.score / 100}
                        tone={delta >= 0 ? 'sage' : 'coral'}
                        delay={0.05 + idx * 0.05}
                      />
                      <span className="an-bench-marker" style={{ left: `${target}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="rp-exec-actions">
              <button type="button" className="dash-btn-secondary dash-btn-sm" onClick={onOpenAnalytics}>
                <BarChart3 size={15} strokeWidth={1.8} />
                <span>Open deep analytics</span>
              </button>
              <button type="button" className="dash-btn-primary dash-btn-sm" onClick={handleDownloadPdf}>
                <Download size={15} strokeWidth={2} />
                <span>Download PDF report card</span>
              </button>
            </div>
          </div>
        </div>
      </DashReveal>

      {/* 3. Live Professional Codyssey Report Card Preview Sheet */}
      <DashReveal as="section" delay={0.08} className="dash-section">
        <div className="dash-section-head">
          <h2 className="dash-section-title">Official Codyssey report card preview</h2>
          <span className="dash-mono dash-section-meta">A4 PDF export · Server-verified record</span>
        </div>
        <DashSectionRule accent="coral" />

        <article className="rp-sheet-outer" aria-label="Codyssey official report card preview">
          <div className="rp-sheet-inner">
            {/* Sheet Brand Header */}
            <div className="rp-sheet-banner">
              <div className="rp-sheet-brand">
                <CodysseyLogo className="rp-sheet-logo" variant="light" />
                <div>
                  <div className="rp-sheet-wordmark">CODYSSEY</div>
                  <div className="dash-mono rp-sheet-tagline">
                    3D Knowledge Campus ·{' '}
                    {scope === 'weekly'
                      ? 'Weekly Performance Digest'
                      : scope === 'mastery'
                        ? 'Mastery & Rubric Transcript'
                        : 'Official Student Report Card'}
                  </div>
                </div>
              </div>

              <div className="rp-sheet-verify">
                <span className="rp-verified-pill">
                  <ShieldCheck size={14} strokeWidth={2.2} />
                  <span>Server verified</span>
                </span>
                <span className="dash-mono rp-sheet-id">{summary.verificationId}</span>
              </div>
            </div>

            {/* Student Identity + Grade Stamp */}
            <div className="rp-sheet-student-row">
              <div className="rp-sheet-student">
                <div className="rp-sheet-avatar" aria-hidden="true">
                  {summary.avatarInitials}
                </div>
                <div>
                  <h3 className="rp-sheet-name">{summary.studentName}</h3>
                  <p className="dash-mono rp-sheet-handle">
                    @{summary.username} · {summary.email}
                  </p>
                  <p className="rp-sheet-meta-line">
                    Level {summary.level} · {summary.xp.toLocaleString()} Total XP · {summary.streakDays}d active streak · Issued {summary.issuedDate}
                  </p>
                </div>
              </div>

              <div className="rp-sheet-grade-box">
                <span className="rp-sheet-grade-kicker">Overall grade</span>
                <span className="rp-sheet-grade-letter">{summary.letterGrade}</span>
                <span className="dash-mono rp-sheet-grade-pct">{summary.overallScore}% mastery</span>
              </div>
            </div>

            {/* Domain Grades Grid inside Report Card */}
            <div className="rp-sheet-domains">
              <div className="rp-sheet-table-head">
                <span>Competency domain</span>
                <span>Progress vs {benchmarkLabel}</span>
                <span className="dash-table-right">Score</span>
                <span className="dash-table-right">Delta</span>
              </div>
              {summary.domains.map((d, idx) => {
                const target = d.benchmarks[benchmark]
                const delta = d.score - target
                return (
                  <div key={d.id} className="rp-sheet-table-row">
                    <div>
                      <strong className="rp-sheet-dom-name">{d.label}</strong>
                      <div className="rp-sheet-dom-sub">{d.detail}</div>
                    </div>
                    <div className="lb-bar-track lb-bar-track-sm an-track-relative" aria-hidden="true">
                      <DashFillingLine
                        ratio={d.score / 100}
                        tone={delta >= 0 ? 'sage' : 'amber'}
                        delay={0.05 + idx * 0.05}
                      />
                      <span className="an-bench-marker" style={{ left: `${target}%` }} />
                    </div>
                    <span className="dash-mono dash-table-right rp-sheet-score">{d.score}%</span>
                    <span
                      className="dash-mono dash-table-right rp-exec-delta"
                      data-positive={delta >= 0}
                    >
                      {delta >= 0 ? `+${delta}%` : `${delta}%`}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Strengths & Recommended Plan inside Report Card */}
            <div className="rp-sheet-notes-grid">
              <div className="rp-sheet-note-box">
                <h4 className="rp-sheet-note-title">Verified strengths</h4>
                <ul className="an-signal-list">
                  {summary.strengths.map((s) => (
                    <li key={s}>
                      <CheckCircle2 size={14} strokeWidth={2} className="lb-tip-icon-good" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rp-sheet-note-box">
                <h4 className="rp-sheet-note-title">Recommended next steps</h4>
                <ul className="an-signal-list">
                  {summary.recommendations.map((r) => (
                    <li key={r}>
                      <Target size={14} strokeWidth={2} className="lb-tip-icon-coral" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sheet Footer & Direct Export Controls */}
            <div className="rp-sheet-footer">
              <div>
                <div className="rp-sheet-sign">Astra AI Mentor · Codyssey Server Verification</div>
                <div className="rp-sheet-fine">
                  Rank #{summary.overallRank} overall ({summary.xp.toLocaleString()} XP) · Rank #{summary.weeklyRank} weekly ({summary.weeklyXp} XP)
                </div>
              </div>
              <div className="rp-sheet-footer-btns">
                <button
                  type="button"
                  className="dash-btn-secondary dash-btn-sm"
                  onClick={() => window.print()}
                >
                  <Printer size={14} strokeWidth={1.8} />
                  <span>Print view</span>
                </button>
                <button
                  type="button"
                  className="dash-btn-primary dash-btn-sm"
                  onClick={handleDownloadPdf}
                >
                  <Download size={14} strokeWidth={2} />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>
        </article>
      </DashReveal>

      {/* 4. District Performance Breakdown Cards */}
      <DashReveal as="section" delay={0.08} className="dash-section">
        <div className="dash-section-head">
          <h2 className="dash-section-title">District performance summaries</h2>
          <span className="dash-section-meta">Jump directly into any campus studio</span>
        </div>
        <DashSectionRule accent="amber" />

        <div className="dash-two-col">
          <div className="dash-card dash-card-interactive">
            <div className="dash-card-top">
              <h3 className="dash-card-title">Reverse Classroom</h3>
              <span className="dash-badge dash-badge-lavender">
                {teaching && teaching.sessions_completed > 0
                  ? `${Math.round(teaching.average_teaching_score)}/100`
                  : 'Ready'}
              </span>
            </div>
            <p className="dash-card-desc">
              {teaching
                ? `${teaching.sessions_completed} completed sessions · ${latestTeachingDate ?? 'Teaching studio'}`
                : 'Teach AI Student Sora to record a rubric-backed explanation score.'}
            </p>
            <button
              type="button"
              className="dash-btn-secondary dash-btn-sm"
              onClick={() => onNavigate('/reverse-classroom')}
            >
              <span>Open studio</span>
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </div>

          <div className="dash-card dash-card-interactive">
            <div className="dash-card-top">
              <h3 className="dash-card-title">Labs &amp; DSA</h3>
              <span className="dash-badge dash-badge-amber">{summary.labCompletionPercent}%</span>
            </div>
            <p className="dash-card-desc">
              {summary.problemsSolved}/{summary.totalProblems} DSA solved ·{' '}
              {devlabs
                ? `${devlabs.stats.exercises_done} exercises · ${formatMinutesOrHours(devlabs.totals.time_spent_s)}`
                : 'Active sandbox progress'}
            </p>
            <button
              type="button"
              className="dash-btn-secondary dash-btn-sm"
              onClick={() => onNavigate('/labs/progress')}
            >
              <span>View labs</span>
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </div>

          <div className="dash-card dash-card-interactive">
            <div className="dash-card-top">
              <h3 className="dash-card-title">Project Milestones</h3>
              <span className="dash-badge dash-badge-mint">
                {summary.projectsCompleted}/{summary.totalProjects}
              </span>
            </div>
            <p className="dash-card-desc">
              {devlabs
                ? `${devlabs.stats.milestones_done} milestones verified across full-stack builds`
                : 'Track studio and full-stack project milestones'}
            </p>
            <button
              type="button"
              className="dash-btn-secondary dash-btn-sm"
              onClick={() => onNavigate('/labs/map/fullstack')}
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
                : 'Complete debugging battles to unlock targeted fault diagnostics.'}
            </p>
            <button
              type="button"
              className="dash-btn-secondary dash-btn-sm"
              onClick={() => onNavigate('/arena/debugging')}
            >
              <span>Open debugging</span>
              <ArrowRight size={14} strokeWidth={2} />
            </button>
          </div>
        </div>
      </DashReveal>

      {/* 5. Achievements Earned */}
      {achievements.length > 0 && (
        <DashReveal as="section" delay={0.1} className="dash-section">
          <div className="dash-section-head">
            <h2 className="dash-section-title">
              <Award size={18} strokeWidth={2} style={{ display: 'inline', verticalAlign: '-3px', marginRight: 8 }} />
              Achievements
            </h2>
            <span className="dash-mono dash-section-meta">
              {unlockedAchievements.length}/{achievements.length} unlocked
            </span>
          </div>
          <DashSectionRule accent="amber" />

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
        </DashReveal>
      )}
    </div>
  )
}
