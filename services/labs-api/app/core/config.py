from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    APP_NAME: str = "Codyssey Labs API"
    APP_VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    # Database: "sqlite" (persistent local file), "postgres" (Supabase/Neon/local PostgreSQL),
    # "mongodb" (Motor/MongoDB), or "memory"
    DATABASE_MODE: str = "sqlite"
    SQLITE_DB_PATH: str = "data/codyssey_labs.sqlite3"
    POSTGRES_DSN: str = ""
    PG_POOL_MIN_SIZE: int = 1
    PG_POOL_MAX_SIZE: int = 10
    PG_SSL_MODE: str = "auto"  # auto | require | disable
    STRICT_DATABASE_MODE: bool = False
    MONGODB_URI: str = "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = "codyssey_labs"
    USE_IN_MEMORY_DB: bool = False

    # Supabase Production Platform (server-side only; never expose service role key)
    SUPABASE_URL: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""
    SUPABASE_JWT_SECRET: str = ""
    SUPABASE_AVATARS_BUCKET: str = "avatars"
    SUPABASE_PRIVATE_BUCKET: str = "student-files"

    # Server & Environment
    NODE_ENV: str = "development"
    PORT: int = 4000
    RATE_LIMIT_PER_MINUTE: int = 120
    AI_RATE_LIMIT_PER_MINUTE: int = 30
    REQUIRE_AUTH_FOR_WRITES: bool = False
    GROQ_API_KEY: str = ""
    GROQ_MODEL: str = ""
    SARVAM_API_KEY: str = ""
    YOUTUBE_API_KEY: str = ""

    # Auth / JWT
    JWT_SECRET_KEY: str = "dev-secret-key-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24

    # Isolated Sandbox Service
    SANDBOX_URL: str = "http://127.0.0.1:8001"
    SANDBOX_TIMEOUT_SECONDS: float = 10.0
    # Hosted execution (OnlineCompiler.io). Server-side only - never exposed to the frontend.
    ONLINECOMPILER_API_KEY: str = ""
    EXECUTION_PROVIDER: str = "auto"  # auto | onlinecompiler | local
    SANDBOX_TOKEN: str = ""  # shared secret for /run-project (never sent to the browser)

    # Practice MongoDB used by the Database Lab (defaults to MONGODB_URI in a separate database)
    LAB_MONGODB_URI: str = ""
    LAB_DB_NAME: str = "codyssey_lab_practice"

    # CORS
    CORS_ORIGIN: str = "http://localhost:3000"
    CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
