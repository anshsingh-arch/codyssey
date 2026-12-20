from pydantic import BaseModel
from typing import List, Optional


class LeaderboardEntry(BaseModel):
    rank: int
    user_id: str
    username: str
    full_name: str
    avatar_initials: str
    level: int
    xp: int
    total_xp: int = 0
    weekly_xp: int = 0
    problems_solved: int
    streak_days: int


class LeaderboardComparisonSlot(BaseModel):
    rank: int
    user_id: str
    username: str
    full_name: str
    avatar_initials: str
    xp: int
    problems_solved: int
    xp_gap: int
    percent_of_target: int


class UserStandingSummary(BaseModel):
    user_id: str
    username: str
    full_name: str
    avatar_initials: str
    rank: int
    total_learners: int
    percentile: int
    xp: int
    level: int
    problems_solved: int
    streak_days: int
    in_top_three: bool
    xp_behind_top_3: int
    xp_behind_leader: int
    xp_lead_over_cutoff: int
    estimated_challenges_to_top_3: int
    vs_top_three: List[LeaderboardComparisonSlot] = []


class LeaderboardBoardSnapshot(BaseModel):
    period: str  # "weekly" | "overall"
    label: str
    date_range: str
    top_performer: Optional[LeaderboardEntry] = None
    top_three: List[LeaderboardEntry] = []
    entries: List[LeaderboardEntry] = []
    me: UserStandingSummary


class WeeklyChampionRecord(BaseModel):
    week_key: str
    week_label: str
    date_range: str
    is_current: bool = False
    top_performer: LeaderboardEntry
    top_three: List[LeaderboardEntry] = []
    entries: List[LeaderboardEntry] = []
    me: UserStandingSummary


class LeaderboardSummaryResponse(BaseModel):
    current_week_key: str
    overall: LeaderboardBoardSnapshot
    weekly: LeaderboardBoardSnapshot
    weekly_history: List[WeeklyChampionRecord] = []


class AchievementItem(BaseModel):
    id: str
    title: str
    description: str
    icon: str
    xp_bonus: int
    unlocked: bool
