# Contributing to CODYSSEY

Thank you for your interest in contributing to **CODYSSEY**!

## Quick Local Setup

### Prerequisites
- **Node.js `24+`** (`apps/web`)
- **Python `3.11+`** (`services/labs-api`, `services/sandbox`)
- Optional: Docker Desktop (`docker compose up --build`)

### 1. Clone & Install
```bash
git clone https://github.com/anshsingh-arch/codyssey.git
cd codyssey

# Frontend dependencies
cd apps/web && npm install

# Backend dependencies
cd ../../services/labs-api && pip install -r requirements.txt
```

### 2. Configure Environment (Optional for Local Dev)
Codyssey works out of the box locally with zero external keys using SQLite (`services/labs-api/data/codyssey_labs.sqlite3`) and deterministic AI/catalog fallbacks.

To test cloud AI, voice, or Supabase features locally, copy the templates (never commit real `.env` files):
- `cp services/labs-api/.env.example services/labs-api/.env`
- `cp apps/web/.env.example apps/web/.env`

### 3. Run the Stack
- **Windows (one command):** `.\dev.ps1`
- **macOS / Linux:** start `services/sandbox` (`:8001`), `services/labs-api` (`:4000`), and `apps/web` (`:5173`) in separate terminals.

## Code Quality & Safety Standards

1. **Server-Owned Scoring & Safety:** Never trust client-submitted XP/mastery totals and never execute untrusted student code on the main API host (`services/labs-api`). Route code execution through `OnlineCompiler.io` or `services/sandbox`.
2. **Design System Consistency:** Preserve Codyssey's warm peach/cream/espresso/coral/gold architectural tokens (`apps/web/src/features/edu/components/StudentDashboard.css`) and keep accessibility & mobile responsiveness (`390px`+) intact.
3. **Database Migrations:** Any PostgreSQL schema or RLS change must be added as an idempotent numbered SQL migration under `supabase/migrations/`.
4. **Tests Required Before Opening a PR:**
   ```bash
   # Frontend
   cd apps/web && npm run lint && npm test && npm run build

   # Backend
   cd services/labs-api && python -m pytest -q
   ```

## Pull Request Flow

1. Branch from `main`: `git checkout -b feat/your-feature`
2. Make focused, atomic commits.
3. Push your branch and open a PR using the repository PR template (Vercel automatically builds a live Preview URL for your PR).
