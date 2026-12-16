-- ==============================================================================
-- HireFlow AI - Migration 001: Core Multi-Tenant Recruitment Schema
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 1. Organizations (Tenants)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 2),
  slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9-]+$'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. Organization Members (Prepared for Phase 10 Auth & RBAC)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'recruiter', 'hiring_manager')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_organization_members_org_id
  ON public.organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_members_user_id
  ON public.organization_members(user_id);

-- ------------------------------------------------------------------------------
-- 3. Jobs
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  legacy_client_id TEXT,
  title TEXT NOT NULL CHECK (char_length(trim(title)) >= 3 AND char_length(title) <= 120),
  department TEXT NOT NULL CHECK (char_length(trim(department)) >= 1),
  location TEXT NOT NULL CHECK (char_length(trim(location)) >= 1),
  employment_type TEXT NOT NULL CHECK (employment_type IN ('Full-time', 'Part-time', 'Contract', 'Internship')),
  workplace_type TEXT NOT NULL CHECK (workplace_type IN ('On-site', 'Hybrid', 'Remote')),
  experience_level TEXT NOT NULL CHECK (experience_level IN ('Entry-level', 'Mid-level', 'Senior', 'Lead', 'Executive')),
  minimum_salary INTEGER CHECK (minimum_salary IS NULL OR minimum_salary >= 0),
  maximum_salary INTEGER CHECK (maximum_salary IS NULL OR maximum_salary >= 0),
  salary_currency TEXT NOT NULL DEFAULT 'USD' CHECK (salary_currency IN ('USD', 'EUR', 'GBP', 'INR', 'CAD')),
  description TEXT NOT NULL CHECK (char_length(trim(description)) >= 20),
  responsibilities TEXT[] NOT NULL DEFAULT '{}',
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  qualifications TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'paused', 'closed')),
  openings INTEGER NOT NULL DEFAULT 1 CHECK (openings >= 1 AND openings <= 999),
  closing_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_jobs_salary_range CHECK (
    minimum_salary IS NULL OR maximum_salary IS NULL OR maximum_salary >= minimum_salary
  ),
  CONSTRAINT uq_jobs_id_org UNIQUE (id, organization_id),
  CONSTRAINT uq_jobs_org_legacy_id UNIQUE (organization_id, legacy_client_id)
);

CREATE INDEX IF NOT EXISTS idx_jobs_org_id ON public.jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_jobs_org_status ON public.jobs(organization_id, status);
CREATE INDEX IF NOT EXISTS idx_jobs_org_created_at ON public.jobs(organization_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_jobs_updated_at ON public.jobs;
CREATE TRIGGER trg_jobs_updated_at
  BEFORE UPDATE ON public.jobs
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 4. Candidates
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  legacy_client_id TEXT,
  first_name TEXT NOT NULL CHECK (char_length(trim(first_name)) >= 2),
  last_name TEXT NOT NULL CHECK (char_length(trim(last_name)) >= 2),
  email TEXT NOT NULL CHECK (char_length(trim(email)) >= 3),
  phone TEXT NOT NULL CHECK (char_length(trim(phone)) >= 7),
  location TEXT NOT NULL CHECK (char_length(trim(location)) >= 1),
  profile_summary TEXT NOT NULL CHECK (char_length(trim(profile_summary)) >= 15),
  current_title TEXT NOT NULL CHECK (char_length(trim(current_title)) >= 1),
  current_company TEXT NOT NULL CHECK (char_length(trim(current_company)) >= 1),
  total_experience NUMERIC(4,1) NOT NULL DEFAULT 0 CHECK (total_experience >= 0 AND total_experience <= 60),
  skills TEXT[] NOT NULL DEFAULT '{}',
  stage TEXT NOT NULL DEFAULT 'applied' CHECK (stage IN ('applied', 'screening', 'shortlisted', 'interview', 'offered', 'hired', 'rejected')),
  source TEXT NOT NULL DEFAULT 'Direct Application' CHECK (source IN ('Direct Application', 'LinkedIn', 'Referral', 'Job Board', 'Agency', 'Other')),
  applied_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_candidates_id_org UNIQUE (id, organization_id),
  CONSTRAINT uq_candidates_org_legacy_id UNIQUE (organization_id, legacy_client_id)
);

CREATE INDEX IF NOT EXISTS idx_candidates_org_id ON public.candidates(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidates_org_stage ON public.candidates(organization_id, stage);
CREATE INDEX IF NOT EXISTS idx_candidates_org_applied_at ON public.candidates(organization_id, applied_at DESC);

DROP TRIGGER IF EXISTS trg_candidates_updated_at ON public.candidates;
CREATE TRIGGER trg_candidates_updated_at
  BEFORE UPDATE ON public.candidates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 5. Candidate-Job Many-to-Many (Enforcing Same-Organization Integrity)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.candidate_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  candidate_id UUID NOT NULL,
  job_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_candidate_jobs_pair UNIQUE (candidate_id, job_id),
  CONSTRAINT fk_candidate_jobs_candidate_org
    FOREIGN KEY (candidate_id, organization_id)
    REFERENCES public.candidates(id, organization_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_candidate_jobs_job_org
    FOREIGN KEY (job_id, organization_id)
    REFERENCES public.jobs(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_candidate_jobs_org_id ON public.candidate_jobs(organization_id);
CREATE INDEX IF NOT EXISTS idx_candidate_jobs_candidate_id ON public.candidate_jobs(candidate_id);
CREATE INDEX IF NOT EXISTS idx_candidate_jobs_job_id ON public.candidate_jobs(job_id);

-- ------------------------------------------------------------------------------
-- 6. Education
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.education (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  degree TEXT NOT NULL CHECK (char_length(trim(degree)) >= 1),
  institution TEXT NOT NULL CHECK (char_length(trim(institution)) >= 1),
  graduation_year INTEGER NOT NULL CHECK (graduation_year >= 1950 AND graduation_year <= 2100),
  field_of_study TEXT NOT NULL CHECK (char_length(trim(field_of_study)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_education_candidate_id ON public.education(candidate_id);

-- ------------------------------------------------------------------------------
-- 7. Certifications
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  candidate_id UUID NOT NULL REFERENCES public.candidates(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(trim(name)) >= 1),
  issuing_organization TEXT NOT NULL CHECK (char_length(trim(issuing_organization)) >= 1),
  year INTEGER NOT NULL CHECK (year >= 1950 AND year <= 2100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_certifications_candidate_id ON public.certifications(candidate_id);

