from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api.v1.router import api_router
from app.core.config import settings
from app.core.http_client import http_pool
from app.db.database import db_manager
from app.learning.router import router as learning_router
from app.seed import migrate_campus_terminology, seed_dev_data
from app.seed_labs import seed_labs_data
from app.seed_projects import seed_projects_data
from app.debugging.store import seed_debugging_challenges
from app.reverse_classroom.rag_service import seed_reverse_classroom_kb
from app.services.sandbox_client import sandbox_client


@asynccontextmanager
async def lifespan(app: FastAPI):
    http_pool.startup()
    await db_manager.connect()
    await seed_dev_data(db_manager.db)
    await seed_projects_data(db_manager.db)
    await seed_labs_data(db_manager.db)
    await seed_debugging_challenges(db_manager.db)
    await seed_reverse_classroom_kb(db_manager.db)
    await migrate_campus_terminology(db_manager.db)
    try:
        yield
    finally:
        await http_pool.shutdown()
        await db_manager.disconnect()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.API_V1_PREFIX)
app.include_router(learning_router)

logger = logging.getLogger("codyssey.api")


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected server error occurred. Please retry."},
    )


@app.get("/health", tags=["Health"])
async def health_check():
    sandbox_ok = await sandbox_client.health()
    db = db_manager.db
    users_count = await db["users"].count_documents({}) if db is not None else 0
    problems_count = await db["coding_problems"].count_documents({}) if db is not None else 0
    return {
        "status": "ok",
        "database_mode": db_manager.active_mode,
        "database_ready": db is not None,
        "sandbox_connected": sandbox_ok,
        "http_pool_active": http_pool.is_active,
        "unified_learning_api": True,
        "seeded_users": users_count,
        "seeded_problems": problems_count,
    }
