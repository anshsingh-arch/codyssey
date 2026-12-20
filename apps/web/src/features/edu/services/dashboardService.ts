import { apiRequest } from "../apiClient";
import type { UserPublic } from "./authService";
import type {
  AchievementItem,
  DashboardResponse,
  LeaderboardEntry,
  LeaderboardSummaryResponse,
  ProjectListItem,
} from "../types/api";
import type { DevLabDashboard } from "../types/devlabs";
import type { TeachingPerformanceDashboard } from "../types/reverseClassroom";
import type { DebuggingIntelligence } from "../types/debugging";

export interface DashboardBootstrapResponse {
  user: UserPublic;
  dashboard: DashboardResponse;
  devlabs: DevLabDashboard | null;
  teaching: TeachingPerformanceDashboard | null;
  debugging: DebuggingIntelligence | null;
  achievements: AchievementItem[];
  projects: ProjectListItem[];
  leaderboard: LeaderboardEntry[];
  leaderboard_summary?: LeaderboardSummaryResponse | null;
}

export const dashboardService = {
  getBootstrap: () =>
    apiRequest<DashboardBootstrapResponse>("/progress/dashboard/bootstrap"),
  getDashboard: () => apiRequest<DashboardResponse>("/progress/dashboard"),
  getLeaderboard: () => apiRequest<LeaderboardEntry[]>("/leaderboard"),
  getLeaderboardSummary: () =>
    apiRequest<LeaderboardSummaryResponse>("/leaderboard/summary"),
};
