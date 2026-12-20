# CODYSSEY

**Explore. Learn. Build. Master.**

Unified AI-assisted 3D educational universe, interactive Knowledge Campus, Student Dashboard, and hands-on coding labs platform.

## Architecture Overview

Codyssey runs as a clean 3-service stack:

- `apps/web/` — React 19 + TypeScript + Vite 8 + Three.js (R3F / Drei) frontend (`http://127.0.0.1:5173`):
  - **Landing Page** (`/`) — Interactive previews, Ask Astra guide, quick-jump command palette
  - **Student Dashboard** (`/dashboard`, `/reports`, `/analytics`) — Unified bootstrap loading, XP/streak/progress stats, learning tracks, 12-week activity grid, leaderboard, and campus quick-jump
  - **3D Knowledge Campus** (`/campus`, `/district/*`) — Starlit walkable campus with Male/Female voxel avatars (Pip & Patch), central Tiranga monument & Astra storytelling, Temple Classroom, Reverse Classroom, Coding Labs, Coding Battle Arena, and Astra Observatory
- `services/labs-api/` — Unified FastAPI backend (`http://127.0.0.1:4000`, proxied at `/api/v1` and `/api/learning`):
  - Auth (JWT + bcrypt), Dashboard bootstrap (`GET /api/v1/progress/dashboard/bootstrap`), Labs, DevLabs, Studio Projects, DSA & Debugging Arena, Reverse Classroom (SSE streaming), AI Mentor Astra (SSE streaming), Temple Classroom AST evaluator (`/api/learning/*`), and atomic XP/Leaderboard service
  - Database modes via `DATABASE_MODE`: `sqlite` (zero-config persistent default at `services/labs-api/data/codyssey_labs.sqlite3`), `postgres` (PostgreSQL JSONB via `asyncpg`), `mongodb` (Motor/MongoDB), or `memory` (ephemeral for unit tests)
- `services/sandbox/` — Isolated Code Execution Sandbox microservice (`http://127.0.0.1:8001`) with bounded async worker queue and SSE verdict streaming (`memory` or `redis` backend)
- `services/api/` — Legacy standalone Temple Classroom reference service (kept for backwards-compatible unit tests; routes are merged into `services/labs-api`)

## Quick Start (Run Everything Together)

From the repository root (`d:\Codyssey`):

```powershell
.\dev.ps1
```

`dev.ps1` automatically detects already-running ports and launches any stopped services cleanly:

- **Landing Page**: `http://127.0.0.1:5173/`
- **Student Dashboard**: `http://127.0.0.1:5173/dashboard`
- **3D Knowledge Campus**: `http://127.0.0.1:5173/campus`
- **Unified Backend API**: `http://127.0.0.1:4000` (`http://127.0.0.1:4000/health`)
- **Isolated Sandbox**: `http://127.0.0.1:8001` (`http://127.0.0.1:8001/health`)

### Demo Sign-In
- **Email**: `ansh@codyssey.dev`
- **Password**: `codyssey123`
- Or register a new account directly from the Dashboard **Sign in** dialog (persisted in SQLite/PostgreSQL/MongoDB).

## Running Services Individually

1. **Isolated Sandbox** (`http://127.0.0.1:8001`):
   ```sh
   cd services/sandbox
   python -m uvicorn main:app --host 127.0.0.1 --port 8001
   ```
2. **Unified Backend API** (`http://127.0.0.1:4000`):
   ```sh
   cd services/labs-api
   python -m uvicorn app.main:app --host 127.0.0.1 --port 4000
   ```
3. **Web Frontend** (`http://127.0.0.1:5173`):
   ```sh
   cd apps/web
   npm run dev
   ```

## Docker Compose (Production-Like Stack)

```sh
docker compose up --build
```

Runs PostgreSQL/MongoDB, Redis, `services/sandbox`, and `services/labs-api` in hardened non-root containers. Copy `services/labs-api/.env.example` to `services/labs-api/.env` to configure `DATABASE_MODE`, `POSTGRES_URI` / `MONGODB_URI`, `GROQ_API_KEY`, or `SARVAM_API_KEY`.

## Verification Commands

```powershell
# Frontend lint, unit tests, typecheck & production build
cd apps/web
npm test
npm run build

# Unified Backend API test suite
cd services/labs-api
python -m pytest tests/test_api.py tests/test_stage_a.py tests/test_stage_b.py tests/test_stage_c.py tests/test_reverse_classroom_api.py tests/test_mentor_api.py -q

# Legacy standalone Learning API tests
cd services/api
python -m pytest -q
```

See [ARCHITECTURE.md](ARCHITECTURE.md) and [docs/BUILD_STATUS.md](docs/BUILD_STATUS.md) for detailed architecture contracts and verification logs.
