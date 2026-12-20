from fastapi import APIRouter, Depends
from typing import Any, Dict, List
from app.db.database import get_db
from app.schemas.dashboard import DashboardBootstrapResponse, DashboardResponse
from app.schemas.leaderboard import AchievementItem, LeaderboardEntry, LeaderboardSummaryResponse
from app.services.auth_service import get_current_user_optional
from app.services.dashboard_service import (
    get_dashboard_bootstrap,
    get_dashboard_data,
    get_leaderboard_entries,
    get_user_achievements,
)
from app.services.leaderboard_service import get_leaderboard_summary

progress_router = APIRouter(prefix="/progress", tags=["Progress & Dashboard"])
leaderboard_router = APIRouter(prefix="/leaderboard", tags=["Leaderboard"])
users_router = APIRouter(prefix="/users", tags=["Users"])
labs_router = APIRouter(prefix="/labs", tags=["Labs"])
projects_router = APIRouter(prefix="/projects", tags=["Projects"])


@progress_router.get("/dashboard", response_model=DashboardResponse)
async def dashboard(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_dashboard_data(db, current_user)


@progress_router.get("/dashboard/bootstrap", response_model=DashboardBootstrapResponse)
async def dashboard_bootstrap(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_dashboard_bootstrap(db, current_user)


@progress_router.get("/achievements", response_model=List[AchievementItem])
async def achievements(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_user_achievements(db, current_user["id"])


@leaderboard_router.get("", response_model=List[LeaderboardEntry])
async def get_leaderboard(db: Any = Depends(get_db)):
    return await get_leaderboard_entries(db)


@leaderboard_router.get("/summary", response_model=LeaderboardSummaryResponse)
async def get_leaderboard_summary_endpoint(
    db: Any = Depends(get_db),
    current_user: Dict[str, Any] = Depends(get_current_user_optional),
):
    return await get_leaderboard_summary(db, current_user)


@users_router.get("/profile")
async def get_profile(current_user: Dict[str, Any] = Depends(get_current_user_optional)):
    return {
        "id": current_user["id"],
        "username": current_user["username"],
        "full_name": current_user["full_name"],
        "xp": current_user.get("xp", 0),
        "level": current_user.get("level", 1),
        "streak_days": current_user.get("streak_days", 1),
    }


@labs_router.get("")
async def list_labs(db: Any = Depends(get_db)):
    return await db["labs"].find({}).to_list(length=100)


@projects_router.get("")
async def list_projects(db: Any = Depends(get_db)):
    return await db["projects"].find({}).to_list(length=100)
