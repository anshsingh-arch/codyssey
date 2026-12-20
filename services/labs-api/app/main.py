from contextlib import asynccontextmanager
import logging
from time import perf_counter
import uuid

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.http_client import http_pool
from app.core.rate_limit import RateLimitMiddleware
from app.db.database import db_manager
from app.debugging import groq_client
from app.learning.router import router as learning_router
from app.reverse_classroom import sarvam_service
from app.seed import (
    ensure_weekly_leaderboard_seed,
    migrate_campus_terminology,
    seed_dev_data,
)
from app.seed_labs import seed_labs_data
from app.seed_projects import seed_projects_data
from app.debugging.store import seed_debugging_challenges
from app.reverse_classroom.rag_service import seed_reverse_classroom_kb
from app.services import online_compiler, storage_service
from app.services.sandbox_client import sandbox_client

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("codyssey.api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.NODE_ENV.lower() == "production":
        if (
            settings.JWT_SECRET_KEY == "dev-secret-key-change-in-production"
            and not settings.SUPABASE_JWT_SECRET.strip()
            and not settings.SUPABASE_URL.strip()
        ):
            logger.warning(
                "Running in production with default JWT_SECRET_KEY and no SUPABASE_JWT_SECRET. "
                "Set a strong 256-bit JWT_SECRET_KEY and/or SUPABASE_JWT_SECRET on Render!"
            )

    http_pool.startup()
    await db_manager.connect()
    await seed_dev_data(db_manager.db)
    await seed_projects_data(db_manager.db)
    await seed_labs_data(db_manager.db)
    await seed_debugging_challenges(db_manager.db)
    await seed_reverse_classroom_kb(db_manager.db)
    await migrate_campus_terminology(db_manager.db)
    await ensure_weekly_leaderboard_seed(db_manager.db)
    logger.info(
        "Codyssey API ready (env=%s, db=%s, supabase_auth=%s, supabase_storage=%s)",
        settings.NODE_ENV,
        db_manager.active_mode,
        bool(settings.SUPABASE_JWT_SECRET.strip() or settings.SUPABASE_URL.strip()),
        storage_service.is_storage_configured(),
    )
    try:
        yield
    finally:
        await http_pool.shutdown()
        await db_manager.disconnect()


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url=None if settings.NODE_ENV.lower() == "production" else "/docs",
    redoc_url=None if settings.NODE_ENV.lower() == "production" else "/redoc",
)

_cors_origins = list(
    dict.fromkeys(
        [
            *settings.CORS_ORIGINS,
            *(o.strip() for o in (settings.CORS_ORIGIN or "").split(",") if o.strip()),
        ]
    )
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RateLimitMiddleware)


@app.middleware("http")
async def security_and_timing_middleware(request: Request, call_next):
    req_id = request.headers.get("x-request-id") or uuid.uuid4().hex[:10]
    t0 = perf_counter()
    response = await call_next(request)
    elapsed_ms = (perf_counter() - t0) * 1000.0
    response.headers["X-Request-Id"] = req_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path != "/health":
        logger.info(
            "req_id=%s %s %s -> %s (%.1fms)",
            req_id,
            request.method,
            request.url.path,
            response.status_code,
            elapsed_ms,
        )
    return response


app.include_router(api_router, prefix=settings.API_V1_PREFIX)
app.include_router(learning_router)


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
        "environment": settings.NODE_ENV,
        "database_mode": db_manager.active_mode,
        "database_ready": db is not None,
        "supabase_auth_enabled": bool(
            settings.SUPABASE_JWT_SECRET.strip() or settings.SUPABASE_URL.strip()
        ),
        "supabase_storage_enabled": storage_service.is_storage_configured(),
        "execution_provider": settings.EXECUTION_PROVIDER,
        "online_compiler_configured": online_compiler.configured(),
        "sandbox_connected": sandbox_ok,
        "http_pool_active": http_pool.is_active,
        "unified_learning_api": True,
        "ai_providers": {
            "groq": groq_client.is_configured(),
            "sarvam": sarvam_service.is_configured(),
            "youtube": bool((settings.YOUTUBE_API_KEY or "").strip()),
        },
        "seeded_users": users_count,
        "seeded_problems": problems_count,
    }
