-- ==============================================================================
-- HireFlow AI - Migration 003: Resumes Table & Private Storage Configuration
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Resumes Metadata & Extraction Table
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resumes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  candidate_id UUID,
  storage_bucket TEXT NOT NULL DEFAULT 'resumes',
  storage_path TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL CHECK (char_length(trim(original_filename)) >= 1),
  mime_type TEXT NOT NULL CHECK (mime_type = 'application/pdf'),
  file_size BIGINT NOT NULL CHECK (file_size > 0 AND file_size <= 10485760),
  file_sha256 TEXT NOT NULL CHECK (char_length(file_sha256) = 64),
  parsing_status TEXT NOT NULL DEFAULT 'pending' CHECK (
    parsing_status IN ('pending', 'completed', 'ocr_required', 'failed')
  ),
  parsing_error TEXT,
  page_count INTEGER CHECK (page_count IS NULL OR page_count >= 0),
  extracted_text TEXT,
  extracted_data JSONB,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_resumes_candidate_org
    FOREIGN KEY (candidate_id, organization_id)
    REFERENCES public.candidates(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_resumes_org_id
  ON public.resumes(organization_id);
CREATE INDEX IF NOT EXISTS idx_resumes_candidate_id
  ON public.resumes(candidate_id);
CREATE INDEX IF NOT EXISTS idx_resumes_org_sha256
  ON public.resumes(organization_id, file_sha256);
CREATE INDEX IF NOT EXISTS idx_resumes_org_status
  ON public.resumes(organization_id, parsing_status);
CREATE INDEX IF NOT EXISTS idx_resumes_uploaded_at
  ON public.resumes(organization_id, uploaded_at DESC);

DROP TRIGGER IF EXISTS trg_resumes_updated_at ON public.resumes;
CREATE TRIGGER trg_resumes_updated_at
  BEFORE UPDATE ON public.resumes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Row Level Security for Resumes (Prepared for Phase 10 Auth)
-- ------------------------------------------------------------------------------
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS resumes_member_access ON public.resumes;
CREATE POLICY resumes_member_access
  ON public.resumes FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

-- ------------------------------------------------------------------------------
-- 3. Private Supabase Storage Bucket ("resumes") & RLS Policies
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resumes', 'resumes', false, 10485760, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS resumes_storage_select ON storage.objects;
CREATE POLICY resumes_storage_select
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
  );

DROP POLICY IF EXISTS resumes_storage_insert ON storage.objects;
CREATE POLICY resumes_storage_insert
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
  );

DROP POLICY IF EXISTS resumes_storage_delete ON storage.objects;
CREATE POLICY resumes_storage_delete
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'resumes'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_org_member(((storage.foldername(name))[1])::UUID)
  );

