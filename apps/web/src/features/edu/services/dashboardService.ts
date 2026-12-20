import { apiRequest } from "../apiClient";
import type { UserPublic } from "./authService";
import type {
  AchievementItem,
  DashboardResponse,
  LeaderboardEntry,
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
}

export const dashboardService = {
  getBootstrap: () =>
    apiRequest<DashboardBootstrapResponse>("/progress/dashboard/bootstrap"),
  getDashboard: () => apiRequest<DashboardResponse>("/progress/dashboard"),
  getLeaderboard: () => apiRequest<LeaderboardEntry[]>("/leaderboard"),
};
