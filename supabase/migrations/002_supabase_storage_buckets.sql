-- Codyssey Production Storage Migration 002 (Supabase Storage Buckets & RLS Policies)
-- Bucket 1: `avatars`       (public read, owner write/delete, max 2 MB, PNG/JPEG/WEBP)
-- Bucket 2: `student-files` (private, signed URLs only, max 10 MB, PDF/Audio/Text)

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'avatars',
    'avatars',
    TRUE,
    2097152,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'student-files',
    'student-files',
    FALSE,
    10485760,
    ARRAY['application/pdf', 'audio/webm', 'audio/mpeg', 'audio/wav', 'text/plain', 'text/markdown']
)
ON CONFLICT (id) DO UPDATE SET
    public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Avatars bucket policies: public read, owner-scoped folder write/update/delete
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects
    FOR SELECT USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatars_owner_insert" ON storage.objects;
CREATE POLICY "avatars_owner_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "avatars_owner_update" ON storage.objects;
CREATE POLICY "avatars_owner_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    )
    WITH CHECK (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "avatars_owner_delete" ON storage.objects;
CREATE POLICY "avatars_owner_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'avatars'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

-- Private student-files bucket policies: strict owner isolation (SELECT + INSERT + UPDATE + DELETE for upsert)
DROP POLICY IF EXISTS "student_files_owner_select" ON storage.objects;
CREATE POLICY "student_files_owner_select" ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'student-files'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "student_files_owner_insert" ON storage.objects;
CREATE POLICY "student_files_owner_insert" ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'student-files'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "student_files_owner_update" ON storage.objects;
CREATE POLICY "student_files_owner_update" ON storage.objects
    FOR UPDATE TO authenticated
    USING (
        bucket_id = 'student-files'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    )
    WITH CHECK (
        bucket_id = 'student-files'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );

DROP POLICY IF EXISTS "student_files_owner_delete" ON storage.objects;
CREATE POLICY "student_files_owner_delete" ON storage.objects
    FOR DELETE TO authenticated
    USING (
        bucket_id = 'student-files'
        AND (storage.foldername(name))[1] = (select auth.uid())::TEXT
    );
