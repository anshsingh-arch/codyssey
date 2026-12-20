import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Crown,
  Flame,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import type {
  LeaderboardBoardSnapshot,
  LeaderboardSummaryResponse,
} from '../types/api'
import { LeaderboardPodium3D } from './LeaderboardPodium3D'
import { formatXpDelta } from './leaderboardData'
import {
  DashFillingLine,
  DashReveal,
  DashSectionRule,
  XpPixelBadge,
} from './DashboardMotion'

export interface LeaderboardSectionProps {
  summary: LeaderboardSummaryResponse
  isOfflinePreview?: boolean
  onBackToOverview: () => void
  onJumpToArena: () => void
}

type LeaderboardPeriod = 'weekly' | 'overall'

const AVATAR_TONES = [
  { bg: '#556870', ink: '#fffaf4' }, // slate
  { bg: '#9b51e0', ink: '#fffaf4' }, // violet
  { bg: '#2b9a8b', ink: '#fffaf4' }, // teal
  { bg: '#f0b93b', ink: '#111111' }, // gold
  { bg: '#ff675f', ink: '#111111' }, // coral
  { bg: '#4f66c8', ink: '#fffaf4' }, // cobalt
  { bg: '#c97b52', ink: '#fffaf4' }, // terracotta
] as const

function avatarToneFor(username: string) {
  let hash = 0
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length]!
}

export function LeaderboardSection({
  summary,
  isOfflinePreview = false,
  onBackToOverview,
  onJumpToArena,
}: LeaderboardSectionProps) {
  const [period, setPeriod] = useState<LeaderboardPeriod>('weekly')
  const [selectedWeekKey, setSelectedWeekKey] = useState<string | null>(null)
  const [selectedRank, setSelectedRank] = useState<1 | 2 | 3>(3)
  const [rankingFilter, setRankingFilter] = useState<'from4' | 'all'>('from4')

  const activeBoard = useMemo<LeaderboardBoardSnapshot>(() => {
    if (period === 'overall') {
      return summary.overall
    }
    if (selectedWeekKey) {
      const matched = summary.weekly_history.find((w) => w.week_key === selectedWeekKey)
      if (matched) {
        return {
          period: 'weekly',
          label: matched.week_label,
          date_range: matched.date_range,
          top_performer: matched.top_performer,
          top_three: matched.top_three,
          entries: matched.entries,
          me: matched.me,
        }
      }
    }
    return summary.weekly
  }, [period, selectedWeekKey, summary])

  const isViewingArchivedWeek =
    period === 'weekly' &&
    Boolean(selectedWeekKey) &&
    selectedWeekKey !== summary.current_week_key

  const weeklyLeader = summary.weekly.top_performer
  const overallLeader = summary.overall.top_performer
  const me = activeBoard.me
  const leaderXp = Math.max(1, activeBoard.top_three[0]?.xp ?? 1)
  const rank3Xp =
    activeBoard.top_three[2]?.xp ??
    activeBoard.top_three[activeBoard.top_three.length - 1]?.xp ??
    0

  const displayedRankings = useMemo(() => {
    const base =
      rankingFilter === 'from4' && activeBoard.entries.length > 3
        ? activeBoard.entries.slice(3)
        : activeBoard.entries
    return base.slice(0, 20)
  }, [activeBoard.entries, rankingFilter])

  const handleSelectPeriod = (next: LeaderboardPeriod) => {
    setPeriod(next)
    if (next === 'overall') {
      setSelectedWeekKey(null)
    }
  }

  const handleSelectWeek = (weekKey: string) => {
    setPeriod('weekly')
    setSelectedWeekKey(weekKey === summary.current_week_key ? null : weekKey)
  }

  return (
    <div className="lb-root">
      {/* 1. Header + Single Global Period Control Bar */}
      <DashReveal as="header" immediate className="dash-card lb-header">
        <div className="lb-header-copy">
          <div className="lb-header-title-row">
            <h1 className="lb-title">Leaderboard</h1>
            <span className="dash-mono lb-header-meta">
              {activeBoard.date_range} · {me.total_learners} learners
            </span>
          </div>
          <p className="lb-subtitle">
            Compare weekly momentum and all-time standings against the top 3 performers.
          </p>
        </div>

        <div className="lb-header-actions">
          <div className="lb-segmented" role="tablist" aria-label="Leaderboard timeframe">
            <button
              type="button"
              role="tab"
              aria-selected={period === 'weekly'}
              data-active={period === 'weekly'}
              className="lb-seg-btn"
              onClick={() => handleSelectPeriod('weekly')}
            >
              <Calendar size={15} strokeWidth={1.8} />
              <span>This week</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={period === 'overall'}
              data-active={period === 'overall'}
              className="lb-seg-btn"
              onClick={() => handleSelectPeriod('overall')}
            >
              <Trophy size={15} strokeWidth={1.8} />
              <span>Overall</span>
            </button>
          </div>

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

      {/* Archived week context banner */}
      {isViewingArchivedWeek && (
        <div className="lb-archive-bar" role="status">
          <span>
            Viewing archived standings for <strong>{activeBoard.label}</strong> ({activeBoard.date_range}).
          </span>
          <button
            type="button"
            className="dash-btn-secondary dash-btn-sm"
            onClick={() => setSelectedWeekKey(null)}
          >
            <span>Return to this week</span>
          </button>
        </div>
      )}

      {/* 2. Dual Spotlight Strip: Weekwise Top Performer + Overall Top Performer */}
      <DashReveal delay={0.05} immediate>
        <section className="lb-spotlight-grid" aria-label="Weekly and overall top performers">
          {weeklyLeader && (
            <button
              type="button"
              className="lb-spotlight-card lb-spotlight-weekly"
              data-active={period === 'weekly' && !isViewingArchivedWeek}
              onClick={() => {
                setPeriod('weekly')
                setSelectedWeekKey(null)
                setSelectedRank(1)
              }}
            >
              <div className="lb-spotlight-top">
                <span className="lb-spotlight-kicker">
                  <Flame size={15} strokeWidth={1.8} />
                  <span>Weekly top performer</span>
                </span>
                <span className="dash-mono lb-spotlight-period">
                  {period === 'weekly' && !isViewingArchivedWeek ? 'Viewing · ' : ''}
                  {summary.weekly.date_range}
                </span>
              </div>

              <div className="lb-spotlight-body">
                <span className="lb-spotlight-avatar lb-avatar-coral" aria-hidden="true">
                  {weeklyLeader.avatar_initials}
                </span>
                <div className="lb-spotlight-person">
                  <span className="lb-spotlight-name">{weeklyLeader.full_name}</span>
                  <span className="dash-mono lb-spotlight-meta">
                    @{weeklyLeader.username} · {weeklyLeader.problems_solved} solved this week
                  </span>
                </div>
                <div className="lb-spotlight-score">
                  <span className="dash-mono lb-spotlight-xp">
                    {weeklyLeader.xp.toLocaleString()} XP
                  </span>
                  <span className="lb-spotlight-sub">Weekly lead</span>
                </div>
              </div>
            </button>
          )}

          {overallLeader && (
            <button
              type="button"
              className="lb-spotlight-card lb-spotlight-overall"
              data-active={period === 'overall'}
              onClick={() => {
                setPeriod('overall')
                setSelectedWeekKey(null)
                setSelectedRank(1)
              }}
            >
              <div className="lb-spotlight-top">
                <span className="lb-spotlight-kicker">
                  <Crown size={15} strokeWidth={1.8} />
                  <span>Overall top performer</span>
                </span>
                <span className="dash-mono lb-spotlight-period">
                  {period === 'overall' ? 'Viewing · ' : ''}
                  All-time
                </span>
              </div>

              <div className="lb-spotlight-body">
                <span className="lb-spotlight-avatar lb-avatar-gold" aria-hidden="true">
                  {overallLeader.avatar_initials}
                </span>
                <div className="lb-spotlight-person">
                  <span className="lb-spotlight-name">{overallLeader.full_name}</span>
                  <span className="dash-mono lb-spotlight-meta">
                    @{overallLeader.username} · Lv {overallLeader.level} · {overallLeader.problems_solved} solved
                  </span>
                </div>
                <div className="lb-spotlight-score">
                  <span className="dash-mono lb-spotlight-xp">
                    {overallLeader.xp.toLocaleString()} XP
                  </span>
                  <span className="lb-spotlight-sub">All-time XP</span>
                </div>
              </div>
            </button>
          )}
        </section>
      </DashReveal>

      {/* 3. Main Split Workspace: 3D Graphical Podium (~63%) + Your Gap to Top 3 (~37%) */}
      <DashReveal delay={0.08} tilt immediate>
        <div className="lb-workspace-split">
          <LeaderboardPodium3D
            board={activeBoard}
            selectedRank={selectedRank}
            onSelectRank={setSelectedRank}
            isOfflinePreview={isOfflinePreview}
          />

          {/* Personal Gap Comparison Card */}
          <aside className="dash-card lb-gap-card" aria-label="Comparison against top 3">
            <div className="lb-gap-head">
              <div className="lb-gap-title-row">
                <h2 className="lb-panel-title">Your gap to top 3</h2>
                <span className="dash-mono lb-rank-pill" data-podium={me.in_top_three}>
                  #{me.rank} of {me.total_learners}
                </span>
              </div>
              <p className="lb-panel-sub">
                {activeBoard.label} standing ·{' '}
                {me.percentile <= 50
                  ? `Top ${me.percentile}% of cohort`
                  : `Ranked #${me.rank} of ${me.total_learners} learners`}
              </p>
            </div>

            {/* Primary Distance Readout */}
            <div className="lb-gap-banner" data-podium={me.in_top_three}>
              <div className="lb-gap-banner-main">
                <span className="lb-gap-banner-label">
                  {me.in_top_three ? 'Podium status' : 'Distance to #3 cutoff'}
                </span>
                <span className="dash-mono lb-gap-banner-value">
                  {me.in_top_three
                    ? me.rank === 1
                      ? 'Leading #1'
                      : `${me.xp_behind_leader.toLocaleString()} XP to #1`
                    : `${me.xp_behind_top_3.toLocaleString()} XP behind`}
                </span>
              </div>
              <div className="lb-gap-banner-foot">
                <span className="dash-mono">
                  You: {me.xp.toLocaleString()} XP
                </span>
                <span className="dash-mono">
                  {me.in_top_three
                    ? me.xp_lead_over_cutoff > 0
                      ? `+${me.xp_lead_over_cutoff.toLocaleString()} XP over #4`
                      : 'On the podium'
                    : `#3 cutoff: ${rank3Xp.toLocaleString()} XP`}
                </span>
              </div>
            </div>

            {/* Interactive Comparison Breakdown vs #1, #2, #3 */}
            <div className="lb-gap-list" role="group" aria-label="Gap to each top 3 performer">
              {me.vs_top_three.map((slot, idx) => {
                const rank = slot.rank as 1 | 2 | 3
                const isMeSlot = slot.user_id === me.user_id
                const isSelected = selectedRank === rank
                const ratio = Math.max(0.06, Math.min(1, slot.percent_of_target / 100))
                const roleLabel =
                  rank === 1 ? 'Leader' : rank === 2 ? 'Runner-up' : 'Top 3 cutoff'

                return (
                  <button
                    key={slot.user_id}
                    type="button"
                    className="lb-gap-row"
                    data-selected={isSelected}
                    data-self={isMeSlot}
                    aria-pressed={isSelected}
                    onClick={() => setSelectedRank(rank)}
                  >
                    <div className="lb-gap-row-top">
                      <div className="lb-gap-row-left">
                        <span className="lb-rank-tag lb-rank-tag-sm" data-rank={rank}>
                          #{rank}
                        </span>
                        <div className="lb-gap-row-text">
                          <span className="lb-gap-row-name">
                            {slot.full_name}
                            {isMeSlot ? ' (You)' : ''}
                          </span>
                          <span className="lb-gap-row-role">
                            {roleLabel} · {slot.xp.toLocaleString()} XP
                          </span>
                        </div>
                      </div>

                      <span
                        className="dash-mono lb-gap-delta"
                        data-state={
                          isMeSlot ? 'self' : slot.xp_gap <= 0 ? 'ahead' : 'behind'
                        }
                      >
                        {isMeSlot ? 'You' : formatXpDelta(slot.xp_gap)}
                      </span>
                    </div>

                    <div className="lb-gap-meter-wrap">
                      <div className="lb-bar-track lb-bar-track-sm" aria-hidden="true">
                        <DashFillingLine
                          ratio={ratio}
                          tone={isMeSlot || slot.xp_gap <= 0 ? 'sage' : 'coral'}
                          delay={0.08 + idx * 0.07}
                        />
                      </div>
                      <span className="dash-mono lb-gap-pct">{slot.percent_of_target}%</span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Actionable Next Step */}
            <div className="lb-gap-action-box">
              <div className="lb-gap-tip">
                {me.in_top_three ? (
                  <CheckCircle2 size={16} strokeWidth={1.8} className="lb-tip-icon-good" />
                ) : (
                  <Target size={16} strokeWidth={1.8} className="lb-tip-icon-coral" />
                )}
                <span>
                  {me.in_top_three
                    ? me.rank === 1
                      ? 'You hold the top spot. Keep your streak active to protect your lead.'
                      : `Earn ${me.xp_behind_leader.toLocaleString()} XP to claim #1 in ${activeBoard.label.toLowerCase()}.`
                    : `About ${me.estimated_challenges_to_top_3} ${me.estimated_challenges_to_top_3 === 1 ? 'challenge' : 'challenges'} (60 XP each) to reach #3.`}
                </span>
              </div>

              <button
                type="button"
                className="dash-btn-primary lb-gap-cta"
                onClick={onJumpToArena}
              >
                <TrendingUp size={15} strokeWidth={2} />
                <span>{me.in_top_three ? 'Defend standing in Arena' : 'Close the gap in Arena'}</span>
                <ArrowRight size={15} strokeWidth={2} />
              </button>
            </div>
          </aside>
        </div>
      </DashReveal>

      {/* 4. Weekwise Top Performers Timeline (Last 4 Weeks) */}
      {summary.weekly_history.length > 0 && (
        <DashReveal as="section" delay={0.06} className="dash-section">
          <div className="dash-section-head">
            <h2 className="dash-section-title">Weekwise top performers</h2>
            <span className="dash-section-meta">Select a week to inspect its top 3 in the 3D stage</span>
          </div>
          <DashSectionRule accent="amber" />

          <div className="lb-weeks-grid">
            {summary.weekly_history.map((wk) => {
              const isSelected =
                period === 'weekly' &&
                ((wk.is_current && !selectedWeekKey) || selectedWeekKey === wk.week_key)
              return (
                <button
                  key={wk.week_key}
                  type="button"
                  className="lb-week-card"
                  data-selected={isSelected}
                  aria-pressed={isSelected}
                  onClick={() => handleSelectWeek(wk.week_key)}
                >
                  <div className="lb-week-top">
                    <span className="lb-week-label">{wk.week_label}</span>
                    <span className="dash-mono lb-week-range">{wk.date_range}</span>
                  </div>

                  <div className="lb-week-winner">
                    <span className="lb-week-avatar" aria-hidden="true">
                      {wk.top_performer.avatar_initials}
                    </span>
                    <div className="lb-week-person">
                      <span className="lb-week-name">{wk.top_performer.full_name}</span>
                      <span className="dash-mono lb-week-xp">
                        {wk.top_performer.xp.toLocaleString()} XP · #1
                      </span>
                    </div>
                  </div>

                  <div className="lb-week-me">
                    <span className="dash-mono">You: #{wk.me.rank}</span>
                    <span
                      className="dash-mono lb-week-gap"
                      data-podium={wk.me.in_top_three}
                    >
                      {wk.me.in_top_three
                        ? 'On podium'
                        : `${wk.me.xp_behind_top_3} XP behind #3`}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </DashReveal>
      )}

      {/* 5. Reference-Matched Rankings Card Feed (Rank Box + Circular Avatar + Pixel XP Badge + Bottom Filling Line) */}
      <DashReveal as="section" delay={0.08} className="dash-card lb-rankings-panel">
        <div className="lb-rankings-head">
          <div className="lb-rankings-title-group">
            <h2 className="lb-rankings-title">Rankings</h2>
            <p className="lb-rankings-sub">
              {activeBoard.period === 'overall' ? 'All-Time' : activeBoard.label} ·{' '}
              {rankingFilter === 'from4' && activeBoard.entries.length > 3
                ? 'from #4'
                : 'all ranks'}
            </p>
          </div>

          <div className="lb-rankings-head-right">
            <div className="lb-rankings-filter" role="group" aria-label="Rankings scope">
              <button
                type="button"
                className="lb-rankings-filter-btn"
                data-active={rankingFilter === 'from4'}
                onClick={() => setRankingFilter('from4')}
              >
                From #4
              </button>
              <button
                type="button"
                className="lb-rankings-filter-btn"
                data-active={rankingFilter === 'all'}
                onClick={() => setRankingFilter('all')}
              >
                All
              </button>
            </div>
            <span className="dash-mono lb-rankings-count-pill">
              {displayedRankings.length} shown
            </span>
          </div>
        </div>

        <div className="lb-rankings-scroll" role="list" aria-label={`${activeBoard.label} rankings`}>
          {displayedRankings.map((entry, idx) => {
            const isMe = entry.user_id === me.user_id
            const isSpotlit = entry.rank <= 3 && selectedRank === entry.rank
            const tone = avatarToneFor(entry.username)
            const ratio = Math.max(0.08, Math.min(1, entry.xp / leaderXp))
            const gapTo3 = rank3Xp - entry.xp

            return (
              <div
                key={entry.user_id}
                role="listitem"
                className={`lb-rank-row-card ${isMe ? 'is-me' : ''}`}
                data-spotlit={isSpotlit}
                onClick={() => {
                  if (entry.rank === 1 || entry.rank === 2 || entry.rank === 3) {
                    setSelectedRank(entry.rank)
                  }
                }}
                style={{ cursor: entry.rank <= 3 ? 'pointer' : undefined }}
              >
                <div className="lb-rank-row-body">
                  <div className="lb-rank-row-left">
                    <span
                      className="dash-mono lb-rank-box"
                      data-rank={entry.rank <= 3 ? entry.rank : undefined}
                    >
                      #{entry.rank}
                    </span>

                    <span
                      className="lb-rank-avatar"
                      style={{ backgroundColor: tone.bg, color: tone.ink }}
                      aria-hidden="true"
                    >
                      {entry.avatar_initials}
                    </span>

                    <div className="lb-rank-identity">
                      <div className="lb-rank-name-row">
                        <span className="lb-rank-name">{entry.full_name}</span>
                        {isMe && <span className="lb-you-tag">You</span>}
                      </div>
                      <span className="dash-mono lb-rank-meta">
                        @{entry.username} · Lv {entry.level} · {entry.problems_solved} solved
                        {entry.rank > 3 && gapTo3 > 0 ? ` · -${gapTo3.toLocaleString()} XP to #3` : ''}
                      </span>
                    </div>
                  </div>

                  <div className="lb-rank-row-right">
                    <span className="dash-mono lb-rank-xp-num">
                      {entry.xp.toLocaleString()}
                    </span>
                    <XpPixelBadge />
                  </div>
                </div>

                {/* Integrated bottom-edge coral-to-amber filling line */}
                <div className="lb-rank-bottom-track" aria-hidden="true">
                  <DashFillingLine
                    ratio={ratio}
                    tone="gradient"
                    delay={Math.min(0.45, idx * 0.05)}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </DashReveal>
    </div>
  )
}
