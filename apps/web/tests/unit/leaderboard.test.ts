import { describe, expect, it } from 'vitest'
import {
  buildBoardSnapshot,
  buildFallbackLeaderboardSummary,
  formatXpDelta,
} from '../../src/features/edu/components/leaderboardData'
import type { LeaderboardEntry } from '../../src/features/edu/types/api'

const SAMPLE_COHORT: LeaderboardEntry[] = [
  { rank: 1, user_id: 'u1', username: 'maya_lin', full_name: 'Maya Lin', avatar_initials: 'ML', level: 6, xp: 1420, problems_solved: 18, streak_days: 14 },
  { rank: 2, user_id: 'u2', username: 'liam_k', full_name: 'Liam Kowalski', avatar_initials: 'LK', level: 5, xp: 1150, problems_solved: 14, streak_days: 11 },
  { rank: 3, user_id: 'u3', username: 'rohan_k', full_name: 'Rohan Kulkarni', avatar_initials: 'RK', level: 5, xp: 1060, problems_solved: 12, streak_days: 8 },
  { rank: 4, user_id: 'u4', username: 'ansh_dev', full_name: 'Ansh Singh', avatar_initials: 'AS', level: 4, xp: 890, problems_solved: 9, streak_days: 9 },
  { rank: 5, user_id: 'u5', username: 'nadia_o', full_name: 'Nadia Okafor', avatar_initials: 'NO', level: 4, xp: 780, problems_solved: 10, streak_days: 7 },
]

describe('leaderboardData', () => {
  it('computes exact distance behind Top 3 when learner is ranked 4th or lower', () => {
    const board = buildBoardSnapshot(
      SAMPLE_COHORT,
      { userId: 'u4', username: 'ansh_dev', fullName: 'Ansh Singh' },
      { period: 'overall', label: 'Overall', dateRange: 'All-time cohort' },
    )

    expect(board.top_performer?.username).toBe('maya_lin')
    expect(board.top_three.map((e) => e.username)).toEqual(['maya_lin', 'liam_k', 'rohan_k'])
    expect(board.me.rank).toBe(4)
    expect(board.me.in_top_three).toBe(false)
    expect(board.me.xp_behind_top_3).toBe(170)
    expect(board.me.xp_behind_leader).toBe(530)
    expect(board.me.estimated_challenges_to_top_3).toBe(3)
    expect(board.me.vs_top_three.map((s) => s.xp_gap)).toEqual([530, 260, 170])
  })

  it('computes lead over #4 cutoff and gap to #1 when learner is inside Top 3', () => {
    const board = buildBoardSnapshot(
      SAMPLE_COHORT,
      { userId: 'u2', username: 'liam_k', fullName: 'Liam Kowalski' },
      { period: 'overall', label: 'Overall', dateRange: 'All-time cohort' },
    )

    expect(board.me.rank).toBe(2)
    expect(board.me.in_top_three).toBe(true)
    expect(board.me.xp_behind_top_3).toBe(0)
    expect(board.me.xp_behind_leader).toBe(270)
    expect(board.me.xp_lead_over_cutoff).toBe(260)
  })

  it('builds a deterministic fallback summary with distinct weekly and overall leaders plus 4 weeks history', () => {
    const summary = buildFallbackLeaderboardSummary(
      [],
      { userId: 'me', username: 'anshsingh', fullName: 'Ansh Singh', xp: 890, level: 4 },
      new Date('2026-12-20T12:00:00Z'),
    )

    expect(summary.overall.top_performer?.username).toBe('maya_lin')
    expect(summary.weekly.top_performer?.username).toBe('rohan_k')
    expect(summary.weekly_history).toHaveLength(4)
    expect(summary.weekly_history[0]?.is_current).toBe(true)
    expect(summary.overall.me.xp_behind_top_3).toBeGreaterThan(0)
    expect(summary.weekly.me.xp_behind_top_3).toBeGreaterThan(0)
  })

  it('formats signed XP gap labels consistently', () => {
    expect(formatXpDelta(0)).toBe('Tied')
    expect(formatXpDelta(170)).toBe('-170 XP')
    expect(formatXpDelta(-120)).toBe('+120 XP')
  })
})
