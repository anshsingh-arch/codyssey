# CODYSSEY — Production Deployment Runbook (Vercel + Render + Supabase)

This runbook documents the verified production configuration for deploying **Codyssey** with low latency for learners in India using:

- **Frontend:** Vercel (`apps/web`, Node 24.x, Edge CDN with Mumbai `bom1` & Bengaluru `blr1` PoPs)
- **Backend:** Render (`services/labs-api`, Docker, **Singapore** region via [render.yaml](../render.yaml))
- **Database, Auth & Storage:** Supabase (**Singapore `ap-southeast-1`**, co-located with Render for ~1–3 ms DB round-trips)
- **Isolated Code Execution:** Hosted OnlineCompiler.io (`ONLINECOMPILER_API_KEY`) or optional Render Private Service (`services/sandbox`) — **never executed on the main API host**

---

## 1. Pre-Deploy Codebase Protections Included

- **Supabase Transaction Pooler (`port 6543`):** `PostgresJSONBDatabase` sets `statement_cache_size=0`, enforces TLS (`ssl="require"`), uses bounded pooling (`min_size=1, max_size=10`), and locks `codyssey_documents` with RLS.
- **SQL Migrations & RLS:**
  - [001_codyssey_core_schema.sql](../supabase/migrations/001_codyssey_core_schema.sql): Hardens `codyssey_documents` (GIN + expression indexes + RLS) and creates typed relational tables (`profiles`, `courses`, `course_modules`, `learning_progress`, `lab_submissions`, `competition_scores`, `user_files`) with foreign keys, per-user RLS (`auth.uid() = user_id`), and auto-profile signup trigger.
  - [002_supabase_storage_buckets.sql](../supabase/migrations/002_supabase_storage_buckets.sql): Creates `avatars` (public read, 2 MB max, PNG/JPEG/WebP, owner write) and `student-files` (private signed URLs, 10 MB max, PDF/audio/text, owner-only policies).
- **Hybrid Supabase Auth:** Frontend (`authService.ts`) uses Supabase Auth GoTrue REST endpoints (Signup, Login, Logout, Password Recovery) when `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set, and the Render backend (`security.py` + `auth_service.py`) verifies Supabase asymmetric JWKS (`ES256`/`RS256` via `/auth/v1/.well-known/jwks.json`), Supabase legacy `HS256` (`SUPABASE_JWT_SECRET`), and legacy Codyssey JWTs with automatic profile provisioning.
- **Cross-Origin API Routing:** Both `/api/v1/*` (`apiClient.ts`) and `/api/learning/*` (`learning/client.ts`) automatically route to `VITE_API_BASE_URL` on Vercel.
- **Render Dynamic `$PORT` & Rate Limiting:** Both Dockerfiles bind `${PORT:-4000}` / `${PORT:-8001}`, and `RateLimitMiddleware` limits general traffic (`120/min`) and AI/execution routes (`30/min`) per client IP.

---

## 2. Step-by-Step Live Rollout Sequence

### Step A — Push Production Branch to GitHub
Commit and push all verified changes to `origin/main` (`https://github.com/anshsingh-arch/codyssey`).

### Step B — Create & Configure Supabase (`ap-southeast-1` Singapore)
1. Create a new Supabase project in **Southeast Asia (Singapore) — `ap-southeast-1`**.
2. Open **SQL Editor** and run in order:
   1. [supabase/migrations/001_codyssey_core_schema.sql](../supabase/migrations/001_codyssey_core_schema.sql)
   2. [supabase/migrations/002_supabase_storage_buckets.sql](../supabase/migrations/002_supabase_storage_buckets.sql)
3. Under **Authentication → URL Configuration**, set:
   - **Site URL:** `https://<your-vercel-domain>.vercel.app`
   - **Redirect URLs:** `https://<your-vercel-domain>.vercel.app/**`
4. Copy these 5 values (never commit them):
   - **Transaction Pooler DSN (`port 6543`):** Project Settings → Database → Connection String → **Transaction pooler** (`postgresql://postgres.<ref>:<password>@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?sslmode=require`)
   - **Project URL:** Project Settings → API → `Project URL`
   - **Anon / Publishable Key:** Project Settings → API → `anon public` (safe for Vercel `VITE_SUPABASE_ANON_KEY`)
   - **Service Role Key:** Project Settings → API → `service_role` (**Render backend ONLY**)
   - **JWT Secret:** Project Settings → API → `JWT Secret` (**Render backend ONLY**)

### Step C — Deploy Backend on Render (Singapore)
1. Open Render Dashboard → **New → Blueprint** → connect `anshsingh-arch/codyssey` (`main`).
2. Render automatically reads [render.yaml](../render.yaml) (`codyssey-labs-api`, Docker, `singapore`, `/health`).
3. Fill in the secret env vars in Render Dashboard:
   - `POSTGRES_DSN` (Supabase Transaction Pooler URI `:6543`)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
   - `CORS_ORIGIN` (`https://<your-vercel-domain>.vercel.app`)
   - Optional AI/Runner keys: `GROQ_API_KEY`, `SARVAM_API_KEY`, `YOUTUBE_API_KEY`, `ONLINECOMPILER_API_KEY`
4. Verify live health endpoint:
   ```bash
   curl https://<your-render-service>.onrender.com/health
   ```
   Confirm `"status": "ok"`, `"database_mode": "postgres"`, `"database_ready": true`, `"supabase_auth_enabled": true`, `"supabase_storage_enabled": true`.

### Step D — Deploy Frontend on Vercel
1. Open Vercel Dashboard → **Add New → Project** → import `anshsingh-arch/codyssey`.
2. Configure:
   - **Root Directory:** `apps/web`
   - **Framework Preset:** Vite (auto-detected from [apps/web/vercel.json](../apps/web/vercel.json))
   - **Node.js Version:** `24.x` (Settings → General → Node.js Version)
3. Set Vercel Production Environment Variables (public values only):
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com/api/v1`
   - `VITE_SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<supabase-anon-public-key>`
4. Deploy, then update `CORS_ORIGIN` on Render and **Site URL** in Supabase Auth to match the final Vercel production domain.

---

## 3. Future Automatic GitHub Deployments

Once connected:
- Every push to `main` runs GitHub Actions CI ([.github/workflows/web.yml](../.github/workflows/web.yml)).
- Render automatically rebuilds and zero-downtime rolls out `codyssey-labs-api` when files under `services/labs-api/` change.
- Vercel automatically builds Preview deployments on Pull Requests and Production deployments on `main` pushes.
- Apply future SQL migrations cleanly in Supabase SQL Editor (or `supabase db push`) **before** merging schema-dependent backend changes.
