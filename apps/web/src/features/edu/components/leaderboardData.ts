import type {
  LeaderboardBoardSnapshot,
  LeaderboardComparisonSlot,
  LeaderboardEntry,
  LeaderboardSummaryResponse,
  UserStandingSummary,
  WeeklyChampionRecord,
} from '../types/api'

const TYPICAL_CHALLENGE_XP = 60

interface CurrentLearnerHint {
  userId?: string | undefined
  username?: string | undefined
  fullName?: string | undefined
  avatarInitials?: string | undefined
  xp?: number | undefined
  level?: number | undefined
  problemsSolved?: number | undefined
  streakDays?: number | undefined
}

function getInitials(name: string, fallback = 'CD'): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase()
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return fallback.slice(0, 2).toUpperCase()
}

function formatWeekRange(weeksAgo: number, now = new Date()): { weekKey: string; dateRange: string } {
  const ref = new Date(now)
  ref.setDate(ref.getDate() - weeksAgo * 7)
  const day = ref.getDay()
  const mondayOffset = day === 0 ? -6 : 1 - day
  const monday = new Date(ref)
  monday.setDate(ref.getDate() + mondayOffset)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const monthFmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' })
  const dateRange =
    monday.getMonth() === sunday.getMonth()
      ? `${monthFmt(monday)} ${monday.getDate()} – ${sunday.getDate()}`
      : `${monthFmt(monday)} ${monday.getDate()} – ${monthFmt(sunday)} ${sunday.getDate()}`

  // Approximate ISO week key for preview mode
  const temp = new Date(Date.UTC(monday.getFullYear(), monday.getMonth(), monday.getDate()))
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1))
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7)
  const weekKey = `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`
  return { weekKey, dateRange }
}

export function buildBoardSnapshot(
  rawEntries: LeaderboardEntry[],
  currentUser: CurrentLearnerHint,
  meta: { period: 'weekly' | 'overall'; label: string; dateRange: string },
): LeaderboardBoardSnapshot {
  const byId = new Map<string, LeaderboardEntry>()
  for (const item of rawEntries) {
    byId.set(item.user_id, { ...item })
  }

  const matched = Array.from(byId.values()).find(
    (entry) =>
      (currentUser.userId && entry.user_id === currentUser.userId) ||
      (currentUser.username && entry.username === currentUser.username),
  )

  if (!matched && (currentUser.userId || currentUser.username)) {
    const uid = currentUser.userId || `local-${currentUser.username}`
    const fullName = currentUser.fullName || currentUser.username || 'Ansh Singh'
    const uname = currentUser.username || 'anshsingh'
    const xp = Math.max(0, currentUser.xp ?? 0)
    byId.set(uid, {
      rank: 0,
      user_id: uid,
      username: uname,
      full_name: fullName,
      avatar_initials: currentUser.avatarInitials || getInitials(fullName, uname),
      level: Math.max(1, currentUser.level ?? 1),
      xp,
      total_xp: xp,
      weekly_xp: meta.period === 'weekly' ? xp : 0,
      problems_solved: Math.max(0, currentUser.problemsSolved ?? 0),
      streak_days: Math.max(0, currentUser.streakDays ?? 1),
    })
  }

  const sorted = Array.from(byId.values())
    .sort((a, b) => {
      if (b.xp !== a.xp) return b.xp - a.xp
      if (b.problems_solved !== a.problems_solved) return b.problems_solved - a.problems_solved
      if (b.streak_days !== a.streak_days) return b.streak_days - a.streak_days
      return a.username.localeCompare(b.username)
    })
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }))

  const meEntry =
    sorted.find(
      (entry) =>
        (currentUser.userId && entry.user_id === currentUser.userId) ||
        (currentUser.username && entry.username === currentUser.username),
    ) ??
    sorted[sorted.length - 1] ?? {
      rank: 1,
      user_id: currentUser.userId || 'local-me',
      username: currentUser.username || 'anshsingh',
      full_name: currentUser.fullName || 'Ansh Singh',
      avatar_initials: currentUser.avatarInitials || 'AS',
      level: currentUser.level ?? 1,
      xp: currentUser.xp ?? 0,
      total_xp: currentUser.xp ?? 0,
      weekly_xp: 0,
      problems_solved: currentUser.problemsSolved ?? 0,
      streak_days: currentUser.streakDays ?? 1,
    }

  const topThree = sorted.slice(0, 3)
  const totalLearners = Math.max(1, sorted.length)
  const inTopThree = meEntry.rank <= 3
  const rank1Xp = topThree[0]?.xp ?? meEntry.xp
  const rank3Xp = topThree[2]?.xp ?? topThree[topThree.length - 1]?.xp ?? meEntry.xp
  const rank4Xp = sorted[3]?.xp ?? 0

  const xpBehindTop3 = inTopThree ? 0 : Math.max(0, rank3Xp - meEntry.xp)
  const xpBehindLeader = Math.max(0, rank1Xp - meEntry.xp)
  const xpLeadOverCutoff = inTopThree && sorted.length >= 4 ? Math.max(0, meEntry.xp - rank4Xp) : 0
  const estimatedChallenges = xpBehindTop3 > 0 ? Math.ceil(xpBehindTop3 / TYPICAL_CHALLENGE_XP) : 0
  const percentile = Math.max(1, Math.min(100, Math.round((meEntry.rank / totalLearners) * 100)))

  const vsTopThree: LeaderboardComparisonSlot[] = topThree.map((target) => {
    const xpGap = target.xp - meEntry.xp
    const percentOfTarget =
      target.xp <= 0 ? 100 : Math.max(0, Math.min(100, Math.round((meEntry.xp / target.xp) * 100)))
    return {
      rank: target.rank,
      user_id: target.user_id,
      username: target.username,
      full_name: target.full_name,
      avatar_initials: target.avatar_initials,
      xp: target.xp,
      problems_solved: target.problems_solved,
      xp_gap: xpGap,
      percent_of_target: percentOfTarget,
    }
  })

  const me: UserStandingSummary = {
    user_id: meEntry.user_id,
    username: meEntry.username,
    full_name: meEntry.full_name,
    avatar_initials: meEntry.avatar_initials,
    rank: meEntry.rank,
    total_learners: totalLearners,
    percentile,
    xp: meEntry.xp,
    level: meEntry.level,
    problems_solved: meEntry.problems_solved,
    streak_days: meEntry.streak_days,
    in_top_three: inTopThree,
    xp_behind_top_3: xpBehindTop3,
    xp_behind_leader: xpBehindLeader,
    xp_lead_over_cutoff: xpLeadOverCutoff,
    estimated_challenges_to_top_3: estimatedChallenges,
    vs_top_three: vsTopThree,
  }

  return {
    period: meta.period,
    label: meta.label,
    date_range: meta.dateRange,
    top_performer: sorted[0] ?? null,
    top_three: topThree,
    entries: sorted,
    me,
  }
}

/**
 * Deterministic preview/fallback summary used only when the backend API is unreachable
 * or before summary payload hydration completes.
 */
export function buildFallbackLeaderboardSummary(
  entries: LeaderboardEntry[],
  currentUser: CurrentLearnerHint,
  now = new Date(),
): LeaderboardSummaryResponse {
  const w0 = formatWeekRange(0, now)
  const w1 = formatWeekRange(1, now)
  const w2 = formatWeekRange(2, now)
  const w3 = formatWeekRange(3, now)

  const meName = currentUser.fullName || 'Ansh Singh'
  const meUsername = currentUser.username || 'anshsingh'
  const meInitials = currentUser.avatarInitials || getInitials(meName, meUsername)
  const meOverallXp = currentUser.xp ?? 890
  const meWeeklyXp = Math.max(90, Math.min(240, Math.round(meOverallXp * 0.24)))

  const seedOverall: LeaderboardEntry[] =
    entries.length >= 4
      ? entries
      : [
          { rank: 1, user_id: 'preview-1', username: 'maya_lin', full_name: 'Maya Lin', avatar_initials: 'ML', level: 6, xp: 1420, total_xp: 1420, weekly_xp: 340, problems_solved: 18, streak_days: 14 },
          { rank: 2, user_id: 'preview-2', username: 'liam_k', full_name: 'Liam Kowalski', avatar_initials: 'LK', level: 5, xp: 1150, total_xp: 1150, weekly_xp: 290, problems_solved: 14, streak_days: 11 },
          { rank: 3, user_id: 'preview-3', username: 'rohan_k', full_name: 'Rohan Kulkarni', avatar_initials: 'RK', level: 5, xp: 1060, total_xp: 1060, weekly_xp: 420, problems_solved: 12, streak_days: 8 },
          { rank: 4, user_id: currentUser.userId || 'preview-me', username: meUsername, full_name: meName, avatar_initials: meInitials, level: currentUser.level ?? 4, xp: meOverallXp, total_xp: meOverallXp, weekly_xp: meWeeklyXp, problems_solved: currentUser.problemsSolved ?? 9, streak_days: currentUser.streakDays ?? 5 },
          { rank: 5, user_id: 'preview-5', username: 'nadia_o', full_name: 'Nadia Okafor', avatar_initials: 'NO', level: 4, xp: 780, total_xp: 780, weekly_xp: 195, problems_solved: 10, streak_days: 7 },
          { rank: 6, user_id: 'preview-6', username: 'zara_patel', full_name: 'Zara Patel', avatar_initials: 'ZP', level: 3, xp: 640, total_xp: 640, weekly_xp: 160, problems_solved: 8, streak_days: 5 },
          { rank: 7, user_id: 'preview-7', username: 'devika_r', full_name: 'Devika Rao', avatar_initials: 'DR', level: 3, xp: 520, total_xp: 520, weekly_xp: 140, problems_solved: 6, streak_days: 4 },
          { rank: 8, user_id: 'preview-8', username: 'ethan_b', full_name: 'Ethan Brooks', avatar_initials: 'EB', level: 2, xp: 410, total_xp: 410, weekly_xp: 110, problems_solved: 5, streak_days: 3 },
          { rank: 9, user_id: 'preview-9', username: 'ananya_m', full_name: 'Ananya Menon', avatar_initials: 'AM', level: 2, xp: 365, total_xp: 365, weekly_xp: 95, problems_solved: 4, streak_days: 4 },
          { rank: 10, user_id: 'preview-10', username: 'kabir_s', full_name: 'Kabir Sharma', avatar_initials: 'KS', level: 2, xp: 310, total_xp: 310, weekly_xp: 80, problems_solved: 4, streak_days: 3 },
          { rank: 11, user_id: 'preview-11', username: 'sofia_c', full_name: 'Sofia Chen', avatar_initials: 'SC', level: 2, xp: 265, total_xp: 265, weekly_xp: 65, problems_solved: 3, streak_days: 2 },
        ]

  const overall = buildBoardSnapshot(seedOverall, currentUser, {
    period: 'overall',
    label: 'Overall',
    dateRange: 'All-time cohort',
  })

  const weeklyRows: LeaderboardEntry[] = seedOverall.map((e, idx) => {
    const derivedWeekly =
      typeof e.weekly_xp === 'number' && e.weekly_xp > 0
        ? e.weekly_xp
        : [340, 290, 420, meWeeklyXp, 195, 160][idx] ?? Math.max(80, Math.round(e.xp * 0.22))
    return {
      ...e,
      xp: derivedWeekly,
      problems_solved: Math.max(1, Math.round(derivedWeekly / 65)),
    }
  })

  const weekly = buildBoardSnapshot(weeklyRows, { ...currentUser, xp: meWeeklyXp }, {
    period: 'weekly',
    label: 'This week',
    dateRange: w0.dateRange,
  })

  const makeHistory = (
    weekKey: string,
    weekLabel: string,
    dateRange: string,
    rows: LeaderboardEntry[],
    myXp: number,
  ): WeeklyChampionRecord => {
    const snap = buildBoardSnapshot(rows, { ...currentUser, xp: myXp }, {
      period: 'weekly',
      label: weekLabel,
      dateRange,
    })
    return {
      week_key: weekKey,
      week_label: weekLabel,
      date_range: dateRange,
      is_current: false,
      top_performer: snap.top_performer ?? snap.entries[0]!,
      top_three: snap.top_three,
      entries: snap.entries,
      me: snap.me,
    }
  }

  const weeklyHistory: WeeklyChampionRecord[] = []
  if (weekly.top_performer) {
    weeklyHistory.push({
      week_key: w0.weekKey,
      week_label: 'This week',
      date_range: w0.dateRange,
      is_current: true,
      top_performer: weekly.top_performer,
      top_three: weekly.top_three,
      entries: weekly.entries,
      me: weekly.me,
    })
  }

  weeklyHistory.push(
    makeHistory(
      w1.weekKey,
      'Last week',
      w1.dateRange,
      [
        { rank: 1, user_id: 'preview-1', username: 'maya_lin', full_name: 'Maya Lin', avatar_initials: 'ML', level: 6, xp: 395, problems_solved: 6, streak_days: 14 },
        { rank: 2, user_id: 'preview-3', username: 'rohan_k', full_name: 'Rohan Kulkarni', avatar_initials: 'RK', level: 4, xp: 310, problems_solved: 5, streak_days: 8 },
        { rank: 3, user_id: 'preview-2', username: 'liam_k', full_name: 'Liam Kowalski', avatar_initials: 'LK', level: 5, xp: 275, problems_solved: 4, streak_days: 11 },
        { rank: 4, user_id: currentUser.userId || 'preview-me', username: meUsername, full_name: meName, avatar_initials: meInitials, level: currentUser.level ?? 4, xp: 230, problems_solved: 3, streak_days: 7 },
        { rank: 5, user_id: 'preview-5', username: 'nadia_o', full_name: 'Nadia Okafor', avatar_initials: 'NO', level: 3, xp: 205, problems_solved: 3, streak_days: 6 },
      ],
      230,
    ),
    makeHistory(
      w2.weekKey,
      '2 weeks ago',
      w2.dateRange,
      [
        { rank: 1, user_id: 'preview-2', username: 'liam_k', full_name: 'Liam Kowalski', avatar_initials: 'LK', level: 4, xp: 360, problems_solved: 5, streak_days: 9 },
        { rank: 2, user_id: 'preview-1', username: 'maya_lin', full_name: 'Maya Lin', avatar_initials: 'ML', level: 5, xp: 325, problems_solved: 5, streak_days: 10 },
        { rank: 3, user_id: 'preview-5', username: 'nadia_o', full_name: 'Nadia Okafor', avatar_initials: 'NO', level: 3, xp: 260, problems_solved: 4, streak_days: 5 },
        { rank: 4, user_id: 'preview-3', username: 'rohan_k', full_name: 'Rohan Kulkarni', avatar_initials: 'RK', level: 3, xp: 220, problems_solved: 3, streak_days: 5 },
        { rank: 5, user_id: currentUser.userId || 'preview-me', username: meUsername, full_name: meName, avatar_initials: meInitials, level: currentUser.level ?? 3, xp: 195, problems_solved: 3, streak_days: 6 },
      ],
      195,
    ),
    makeHistory(
      w3.weekKey,
      '3 weeks ago',
      w3.dateRange,
      [
        { rank: 1, user_id: 'preview-5', username: 'nadia_o', full_name: 'Nadia Okafor', avatar_initials: 'NO', level: 2, xp: 320, problems_solved: 5, streak_days: 6 },
        { rank: 2, user_id: 'preview-1', username: 'maya_lin', full_name: 'Maya Lin', avatar_initials: 'ML', level: 4, xp: 295, problems_solved: 4, streak_days: 7 },
        { rank: 3, user_id: currentUser.userId || 'preview-me', username: meUsername, full_name: meName, avatar_initials: meInitials, level: currentUser.level ?? 3, xp: 250, problems_solved: 4, streak_days: 5 },
        { rank: 4, user_id: 'preview-2', username: 'liam_k', full_name: 'Liam Kowalski', avatar_initials: 'LK', level: 3, xp: 225, problems_solved: 3, streak_days: 5 },
      ],
      250,
    ),
  )

  return {
    current_week_key: w0.weekKey,
    overall,
    weekly,
    weekly_history: weeklyHistory,
  }
}

export function formatXpDelta(gap: number): string {
  if (gap === 0) return 'Tied'
  if (gap > 0) return `-${gap.toLocaleString()} XP`
  return `+${Math.abs(gap).toLocaleString()} XP`
}
