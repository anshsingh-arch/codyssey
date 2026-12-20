-- Codyssey Production Schema Migration 001 (Supabase PostgreSQL 16)
-- Non-destructive, idempotent DDL: preserves existing data while hardening RLS,
-- adding JSONB expression indexes, and creating typed relational domain tables.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Unified Document Store (used by Render FastAPI labs-api across all 35 collections)
CREATE TABLE IF NOT EXISTS public.codyssey_documents (
    id BIGSERIAL PRIMARY KEY,
    collection TEXT NOT NULL,
    doc_key TEXT,
    payload JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_codyssey_docs_collection
    ON public.codyssey_documents (collection);
CREATE UNIQUE INDEX IF NOT EXISTS idx_codyssey_docs_coll_key
    ON public.codyssey_documents (collection, doc_key)
    WHERE doc_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_payload_gin
    ON public.codyssey_documents USING GIN (payload);
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_user_id
    ON public.codyssey_documents (collection, (payload->>'user_id'))
    WHERE payload ? 'user_id';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_email
    ON public.codyssey_documents (collection, (payload->>'email'))
    WHERE payload ? 'email';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_username
    ON public.codyssey_documents (collection, (payload->>'username'))
    WHERE payload ? 'username';
CREATE INDEX IF NOT EXISTS idx_codyssey_docs_updated_at
    ON public.codyssey_documents (collection, updated_at DESC);

-- Lock down codyssey_documents from PostgREST anon/authenticated browser access.
-- Render backend connects via Supabase PostgreSQL role / service role with full access.
ALTER TABLE public.codyssey_documents ENABLE ROW LEVEL SECURITY;

-- 2. Relational User Profiles (linked 1:1 with Supabase Auth auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL DEFAULT 'Codyssey Learner',
    avatar_initials TEXT NOT NULL DEFAULT 'CL',
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'mentor', 'admin')),
    preferred_language TEXT NOT NULL DEFAULT 'Hindi (Prioritised)',
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    streak_days INTEGER NOT NULL DEFAULT 1 CHECK (streak_days >= 0),
    preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_xp_desc ON public.profiles (xp DESC);

-- 3. Personalised AI Courses & Modules
CREATE TABLE IF NOT EXISTS public.courses (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    topic TEXT NOT NULL,
    title TEXT NOT NULL,
    preferred_language TEXT NOT NULL,
    knowledge_level TEXT NOT NULL CHECK (knowledge_level IN ('beginner', 'intermediate', 'advanced')),
    learning_goal TEXT NOT NULL,
    study_time_minutes INTEGER NOT NULL DEFAULT 120 CHECK (study_time_minutes BETWEEN 30 AND 360),
    ai_provider TEXT NOT NULL DEFAULT 'curated_ai',
    completed_modules INTEGER NOT NULL DEFAULT 0,
    total_modules INTEGER NOT NULL DEFAULT 0,
    progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_courses_user_updated ON public.courses (user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.course_modules (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    module_index INTEGER NOT NULL,
    title TEXT NOT NULL,
    objective TEXT NOT NULL,
    video_id TEXT NOT NULL,
    video_channel TEXT NOT NULL,
    video_language TEXT NOT NULL,
    heuristic_rank INTEGER NOT NULL DEFAULT 85 CHECK (heuristic_rank BETWEEN 0 AND 100),
    watched_percent INTEGER NOT NULL DEFAULT 0 CHECK (watched_percent BETWEEN 0 AND 100),
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    quiz_passed BOOLEAN NOT NULL DEFAULT FALSE,
    quiz_best_score INTEGER NOT NULL DEFAULT 0 CHECK (quiz_best_score BETWEEN 0 AND 100),
    notes_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    transcript_payload JSONB NOT NULL DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_course_modules_course ON public.course_modules (course_id, module_index);
CREATE INDEX IF NOT EXISTS idx_course_modules_user ON public.course_modules (user_id);

-- 4. Learning Progress Summary (1:1 per learner)
CREATE TABLE IF NOT EXISTS public.learning_progress (
    user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
    solved_problem_ids TEXT[] NOT NULL DEFAULT '{}',
    completed_lab_ids TEXT[] NOT NULL DEFAULT '{}',
    completed_project_ids TEXT[] NOT NULL DEFAULT '{}',
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
    level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
    streak_days INTEGER NOT NULL DEFAULT 0 CHECK (streak_days >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Virtual Lab & Battle Arena Submissions
CREATE TABLE IF NOT EXISTS public.lab_submissions (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('dsa', 'debugging', 'devlab', 'project', 'temple')),
    challenge_id TEXT NOT NULL,
    language TEXT NOT NULL,
    verdict TEXT NOT NULL,
    passed_tests INTEGER NOT NULL DEFAULT 0,
    total_tests INTEGER NOT NULL DEFAULT 0,
    execution_time_ms REAL,
    xp_awarded INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_submissions_user_created
    ON public.lab_submissions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_lab_submissions_challenge
    ON public.lab_submissions (category, challenge_id);

-- 6. Competition & Weekly Leaderboard Scores
CREATE TABLE IF NOT EXISTS public.competition_scores (
    id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    iso_week_key TEXT NOT NULL,
    weekly_xp INTEGER NOT NULL DEFAULT 0 CHECK (weekly_xp >= 0),
    weekly_problems_solved INTEGER NOT NULL DEFAULT 0 CHECK (weekly_problems_solved >= 0),
    total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, iso_week_key)
);

CREATE INDEX IF NOT EXISTS idx_competition_week_rank
    ON public.competition_scores (iso_week_key, weekly_xp DESC);

-- 7. Supabase Storage Asset Registry
CREATE TABLE IF NOT EXISTS public.user_files (
    id TEXT PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    bucket TEXT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    filename TEXT NOT NULL,
    content_type TEXT NOT NULL,
    size_bytes BIGINT NOT NULL CHECK (size_bytes > 0),
    category TEXT NOT NULL CHECK (category IN ('avatar', 'notes_pdf', 'report_card', 'audio', 'document')),
    is_public BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_files_user_cat
    ON public.user_files (user_id, category, created_at DESC);

-- 8. Row Level Security (RLS) Policies — Strict Per-User Isolation
-- Uses `(select auth.uid())` initPlan optimization + explicit `TO authenticated` clauses.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competition_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_files ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE TO authenticated
    USING ((select auth.uid()) = id)
    WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS "courses_all_own" ON public.courses;
CREATE POLICY "courses_all_own" ON public.courses
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "course_modules_all_own" ON public.course_modules;
CREATE POLICY "course_modules_all_own" ON public.course_modules
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "learning_progress_select_own" ON public.learning_progress;
CREATE POLICY "learning_progress_select_own" ON public.learning_progress
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "lab_submissions_select_own" ON public.lab_submissions;
CREATE POLICY "lab_submissions_select_own" ON public.lab_submissions
    FOR SELECT TO authenticated
    USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "competition_scores_read_authenticated" ON public.competition_scores;
CREATE POLICY "competition_scores_read_authenticated" ON public.competition_scores
    FOR SELECT TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "user_files_all_own" ON public.user_files;
CREATE POLICY "user_files_all_own" ON public.user_files
    FOR ALL TO authenticated
    USING ((select auth.uid()) = user_id)
    WITH CHECK ((select auth.uid()) = user_id);

-- 9. Auto-create Profile & Progress row when a user signs up via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    base_name TEXT;
    clean_handle TEXT;
    initials TEXT;
BEGIN
    base_name := COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'full_name'), ''),
        SPLIT_PART(COALESCE(NEW.email, 'learner'), '@', 1)
    );
    clean_handle := REGEXP_REPLACE(LOWER(COALESCE(
        NULLIF(TRIM(NEW.raw_user_meta_data->>'username'), ''),
        SPLIT_PART(COALESCE(NEW.email, 'learner'), '@', 1)
    )), '[^a-z0-9_-]', '', 'g');
    IF LENGTH(clean_handle) < 3 THEN
        clean_handle := 'learner_' || SUBSTRING(NEW.id::TEXT, 1, 6);
    END IF;
    initials := UPPER(LEFT(base_name, 2));

    INSERT INTO public.profiles (id, username, email, full_name, avatar_initials)
    VALUES (NEW.id, clean_handle || '_' || SUBSTRING(NEW.id::TEXT, 1, 4), LOWER(NEW.email), base_name, initials)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.learning_progress (user_id)
    VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_auth_user() FROM anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();
