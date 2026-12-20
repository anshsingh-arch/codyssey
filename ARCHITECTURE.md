# Codyssey System Architecture

## 1. Stack & Repository Boundaries

Codyssey is a unified 3-service monorepo built for stability, low latency, and clean separation between the 3D/UI client, the API/data plane, and untrusted learner code execution.

```text
apps/web/                     React 19 + TypeScript + Vite 8 + Three.js (R3F/Drei) + Zustand
  src/app/                    App router, global RenderBoundary crash guards, shell styles
  src/features/landing/       Landing page, Ask Astra guide, LogoCutoutPreloader, command palette
  src/features/edu/           Student Dashboard, SSE client, Labs, Arena, Reverse Classroom, Mentor UI
  src/world/                  3D Knowledge Campus scene, terrain, foliage, districts, interiors
  src/world/camera/           Orthographic inspection camera & damped zoom
  src/world/player/           Fixed-step physics, sub-frame interpolation, distortion-free FOV, avatars
  src/ui/                     Campus HUD, minimap, map modal, guide modal, avatar selector, Astra flag card
services/labs-api/            Unified FastAPI Backend (:4000) — serves /api/v1/* and /api/learning/*
  app/api/v1/routers/         Auth, Dashboard/Bootstrap, Labs, DevLabs, Projects, Arena, Debugging, Mentor, Reverse Classroom
  app/learning/               Unified Temple Classroom AST evaluator & deterministic coaching (/api/learning/*)
  app/core/                   Settings, bcrypt/JWT security, TTL cache, shared pooled httpx.AsyncClient, SSE helpers
  app/db/                     4-mode DB manager: SQLite (default), PostgreSQL JSONB (asyncpg), MongoDB (Motor), In-Memory
  app/services/               Parallel dashboard bootstrap, atomic XP/leaderboard service, sandbox client
services/sandbox/             Isolated Code Execution Microservice (:8001)
  main.py                     /health, /execute, /run-project, /jobs/execute, /jobs/{id}, /jobs/{id}/stream
  queue_worker.py             Bounded async worker queue (in-memory locally, optional Redis via REDIS_URL)
services/api/                 Legacy standalone Temple Classroom API (retained for compatibility tests)
docs/                         Source-of-truth design specs, roadmap, and BUILD_STATUS.md
```

## 2. Frontend & 3D Campus Contracts

- **Crash Isolation**: Top-level `<RenderBoundary>` guards wrap `LandingPage`, `StudentDashboard`, and `WorldViewport` independently so an error in one view offers immediate recovery without blanking the app.
- **3D Rendering Stability**:
  - Distortion-free camera projection (`54°` default vertical FOV, constant FOV + smooth dolly zoom in 3rd-person, `near = 0.22` for depth precision, continuous binary-refined camera collision pullback).
  - Fixed `1/120s` physics stepping with sub-frame alpha interpolation, critically-damped look smoothing, and zero idle React re-render storms (`mapPlayer` scoped out of the `Canvas` parent tree).
  - Trilinear mipmap filtering + GPU-capped anisotropic filtering + proportional UV tiling across all procedural textures, plus screen-space sky dithering and polygon-offset layering to eliminate coplanar Z-fighting.
- **Dashboard Data Flow**: `StudentDashboard` loads via a single aggregated `GET /api/v1/progress/dashboard/bootstrap` call (with graceful fallback to individual endpoints or local offline preview mode if the backend is unavailable).

## 3. Unified Backend & Database Layer

- **Single API Origin**: Vite proxies both `/api/v1/*` and `/api/learning/*` to `http://127.0.0.1:4000`.
- **Database Modes (`DATABASE_MODE`)**:
  - `sqlite` *(default)*: Zero-config persistent local database at `services/labs-api/data/codyssey_labs.sqlite3` with WAL mode and `datetime`-preserving JSON serialization.
  - `postgres`: Production `PostgresJSONBDatabase` (`asyncpg` connection pool, GIN-indexed `JSONB` tables, `SELECT ... FOR UPDATE` row-locked atomic transactions).
  - `mongodb`: Async Motor client (`MONGODB_URI`, `MONGODB_DB_NAME=codyssey_labs`) with automatic fallback to SQLite if unreachable in local dev.
  - `memory`: Fast ephemeral store used automatically under `pytest`.
- **Atomic Scoring & Caching**: All XP, level, and leaderboard mutations route through `app/services/xp_service.py` with automatic TTL cache invalidation.
- **Pooled Outbound HTTP & Streaming**: One lifespan-managed `httpx.AsyncClient` (`app/core/http_client.py`) serves Sandbox, Groq, Sarvam, and coaching requests; Astra Mentor and Reverse Classroom stream responses incrementally over SSE with `AbortController` cleanup.
- **Global Error Guard**: Unhandled exceptions return clean JSON `500` responses without exposing tracebacks.

## 4. Security & Code Execution Boundaries

- **Server-Owned State**: Identity (JWT + bcrypt), scores, XP, streaks, hint tiers, and hidden test fixtures are enforced server-side. AI responses are treated as untrusted text and never grant mastery or execute commands.
- **Isolated Execution**: Learner code never runs on the API host process. Temple Classroom uses a bounded Python AST interpreter; multi-language arena/lab execution delegates to `services/sandbox` (`:8001`) behind a bounded worker queue with wall timeouts, output caps, and optional `SANDBOX_TOKEN` authentication. Production deployments use hardened non-root containers (`services/labs-api/Dockerfile`, `services/sandbox/Dockerfile`).
