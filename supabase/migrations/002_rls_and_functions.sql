-- ==============================================================================
-- HireFlow AI - Migration 002: Row Level Security & Transactional RPCs
-- ==============================================================================
-- IMPORTANT SECURITY NOTE:
-- All tables enable RLS with strict membership checks against auth.uid().
-- Zero unrestricted public (anon) policies are created.
-- Prior to Phase 10 authentication, local development server-side routes use
-- the service role guarded strictly by NODE_ENV !== 'production' and
-- ENABLE_DEV_TENANT_ACCESS=true.
-- ==============================================================================

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.candidate_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.education ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certifications ENABLE ROW LEVEL SECURITY;

-- Helper: verify current authenticated user belongs to target organization
CREATE OR REPLACE FUNCTION public.is_org_member(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.organization_id = target_org_id
      AND m.user_id = auth.uid()
  );
$$;

-- Helper: verify current authenticated user is owner or admin of target organization
CREATE OR REPLACE FUNCTION public.is_org_admin(target_org_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members m
    WHERE m.organization_id = target_org_id
      AND m.user_id = auth.uid()
      AND m.role IN ('owner', 'admin')
  );
$$;

-- Organizations policies
CREATE POLICY orgs_select_member
  ON public.organizations FOR SELECT
  TO authenticated
  USING (public.is_org_member(id));

CREATE POLICY orgs_update_admin
  ON public.organizations FOR UPDATE
  TO authenticated
  USING (public.is_org_admin(id))
  WITH CHECK (public.is_org_admin(id));

-- Organization members policies
CREATE POLICY org_members_select_member
  ON public.organization_members FOR SELECT
  TO authenticated
  USING (public.is_org_member(organization_id));

CREATE POLICY org_members_manage_admin
  ON public.organization_members FOR ALL
  TO authenticated
  USING (public.is_org_admin(organization_id))
  WITH CHECK (public.is_org_admin(organization_id));

-- Jobs policies
CREATE POLICY jobs_member_access
  ON public.jobs FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

-- Candidates policies
CREATE POLICY candidates_member_access
  ON public.candidates FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

-- Candidate-Job link policies
CREATE POLICY candidate_jobs_member_access
  ON public.candidate_jobs FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

-- Education policies (scoped via owning candidate's organization_id)
CREATE POLICY education_member_access
  ON public.education FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND public.is_org_member(c.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND public.is_org_member(c.organization_id)
    )
  );

-- Certifications policies (scoped via owning candidate's organization_id)
CREATE POLICY certifications_member_access
  ON public.certifications FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND public.is_org_member(c.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.candidates c
      WHERE c.id = candidate_id
        AND public.is_org_member(c.organization_id)
    )
  );

-- ------------------------------------------------------------------------------
-- Transactional Candidate Create RPC
-- Atomically creates candidate + education + certifications + candidate_jobs
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_candidate_with_relations(
  p_organization_id UUID,
  p_legacy_client_id TEXT,
  p_first_name TEXT,
  p_last_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_location TEXT,
  p_profile_summary TEXT,
  p_current_title TEXT,
  p_current_company TEXT,
  p_total_experience NUMERIC,
  p_skills TEXT[],
  p_stage TEXT,
  p_source TEXT,
  p_applied_at TIMESTAMPTZ,
  p_education JSONB DEFAULT '[]'::jsonb,
  p_certifications JSONB DEFAULT '[]'::jsonb,
  p_job_ids UUID[] DEFAULT '{}'::uuid[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_candidate_id UUID;
BEGIN
  INSERT INTO public.candidates (
    organization_id, legacy_client_id, first_name, last_name, email, phone,
    location, profile_summary, current_title, current_company, total_experience,
    skills, stage, source, applied_at
  )
  VALUES (
    p_organization_id, p_legacy_client_id, p_first_name, p_last_name, p_email, p_phone,
    p_location, p_profile_summary, p_current_title, p_current_company, p_total_experience,
    COALESCE(p_skills, '{}'), p_stage, p_source, COALESCE(p_applied_at, now())
  )
  RETURNING id INTO v_candidate_id;

  IF jsonb_array_length(COALESCE(p_education, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.education (candidate_id, degree, institution, graduation_year, field_of_study)
    SELECT
      v_candidate_id,
      e->>'degree',
      e->>'institution',
      (e->>'graduationYear')::INTEGER,
      e->>'fieldOfStudy'
    FROM jsonb_array_elements(p_education) AS e;
  END IF;

  IF jsonb_array_length(COALESCE(p_certifications, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.certifications (candidate_id, name, issuing_organization, year)
    SELECT
      v_candidate_id,
      c->>'name',
      c->>'issuingOrganization',
      (c->>'year')::INTEGER
    FROM jsonb_array_elements(p_certifications) AS c;
  END IF;

  IF array_length(p_job_ids, 1) IS NOT NULL THEN
    INSERT INTO public.candidate_jobs (organization_id, candidate_id, job_id)
    SELECT p_organization_id, v_candidate_id, j.id
    FROM public.jobs j
    WHERE j.organization_id = p_organization_id
      AND j.id = ANY(p_job_ids)
    ON CONFLICT (candidate_id, job_id) DO NOTHING;
  END IF;

  RETURN v_candidate_id;
END;
$$;

-- ------------------------------------------------------------------------------
-- Transactional Candidate Update RPC
-- Atomically updates candidate + replaces education, certifications, candidate_jobs
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_candidate_with_relations(
  p_organization_id UUID,
  p_candidate_id UUID,
  p_first_name TEXT,
  p_last_name TEXT,
  p_email TEXT,
  p_phone TEXT,
  p_location TEXT,
  p_profile_summary TEXT,
  p_current_title TEXT,
  p_current_company TEXT,
  p_total_experience NUMERIC,
  p_skills TEXT[],
  p_stage TEXT,
  p_source TEXT,
  p_education JSONB DEFAULT '[]'::jsonb,
  p_certifications JSONB DEFAULT '[]'::jsonb,
  p_job_ids UUID[] DEFAULT '{}'::uuid[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_updated_id UUID;
BEGIN
  UPDATE public.candidates
  SET
    first_name = p_first_name,
    last_name = p_last_name,
    email = p_email,
    phone = p_phone,
    location = p_location,
    profile_summary = p_profile_summary,
    current_title = p_current_title,
    current_company = p_current_company,
    total_experience = p_total_experience,
    skills = COALESCE(p_skills, '{}'),
    stage = p_stage,
    source = p_source
  WHERE id = p_candidate_id
    AND organization_id = p_organization_id
  RETURNING id INTO v_updated_id;

  IF v_updated_id IS NULL THEN
    RETURN NULL;
  END IF;

  DELETE FROM public.education WHERE candidate_id = p_candidate_id;
  IF jsonb_array_length(COALESCE(p_education, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.education (candidate_id, degree, institution, graduation_year, field_of_study)
    SELECT
      p_candidate_id,
      e->>'degree',
      e->>'institution',
      (e->>'graduationYear')::INTEGER,
      e->>'fieldOfStudy'
    FROM jsonb_array_elements(p_education) AS e;
  END IF;

  DELETE FROM public.certifications WHERE candidate_id = p_candidate_id;
  IF jsonb_array_length(COALESCE(p_certifications, '[]'::jsonb)) > 0 THEN
    INSERT INTO public.certifications (candidate_id, name, issuing_organization, year)
    SELECT
      p_candidate_id,
      c->>'name',
      c->>'issuingOrganization',
      (c->>'year')::INTEGER
    FROM jsonb_array_elements(p_certifications) AS c;
  END IF;

  DELETE FROM public.candidate_jobs
  WHERE organization_id = p_organization_id
    AND candidate_id = p_candidate_id;

  IF array_length(p_job_ids, 1) IS NOT NULL THEN
    INSERT INTO public.candidate_jobs (organization_id, candidate_id, job_id)
    SELECT p_organization_id, p_candidate_id, j.id
    FROM public.jobs j
    WHERE j.organization_id = p_organization_id
      AND j.id = ANY(p_job_ids)
    ON CONFLICT (candidate_id, job_id) DO NOTHING;
  END IF;

  RETURN v_updated_id;
END;
$$;

