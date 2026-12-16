-- ==============================================================================
-- HireFlow AI - Migration 004: AI Screening Results & Agent Execution Logs
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Screening Results Table (Explainable Scores + Human Recruiter Overrides)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.screening_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  job_id UUID NOT NULL,
  candidate_id UUID NOT NULL,
  resume_id UUID REFERENCES public.resumes(id) ON DELETE SET NULL,
  matching_score INTEGER NOT NULL CHECK (matching_score >= 0 AND matching_score <= 100),
  matched_skills TEXT[] NOT NULL DEFAULT '{}',
  missing_skills TEXT[] NOT NULL DEFAULT '{}',
  relevant_experience TEXT NOT NULL,
  strengths TEXT[] NOT NULL DEFAULT '{}',
  areas_to_review TEXT[] NOT NULL DEFAULT '{}',
  explanation TEXT NOT NULL,
  recruiter_override_score INTEGER CHECK (
    recruiter_override_score IS NULL OR (recruiter_override_score >= 0 AND recruiter_override_score <= 100)
  ),
  recruiter_override_notes TEXT,
  reviewed_by_human BOOLEAN NOT NULL DEFAULT false,
  rank_position INTEGER CHECK (rank_position IS NULL OR rank_position >= 1),
  ranking_rationale TEXT,
  model_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_screening_org_job_candidate UNIQUE (organization_id, job_id, candidate_id),
  CONSTRAINT fk_screening_job_org
    FOREIGN KEY (job_id, organization_id)
    REFERENCES public.jobs(id, organization_id)
    ON DELETE CASCADE,
  CONSTRAINT fk_screening_candidate_org
    FOREIGN KEY (candidate_id, organization_id)
    REFERENCES public.candidates(id, organization_id)
    ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_screening_results_org_job
  ON public.screening_results(organization_id, job_id);
CREATE INDEX IF NOT EXISTS idx_screening_results_org_candidate
  ON public.screening_results(organization_id, candidate_id);
CREATE INDEX IF NOT EXISTS idx_screening_results_org_score
  ON public.screening_results(organization_id, matching_score DESC);

DROP TRIGGER IF EXISTS trg_screening_results_updated_at ON public.screening_results;
CREATE TRIGGER trg_screening_results_updated_at
  BEFORE UPDATE ON public.screening_results
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ------------------------------------------------------------------------------
-- 2. AI Agent Runs Audit & Retry Log
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.ai_agent_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL CHECK (
    agent_name IN ('jd_parser', 'resume_parser', 'resume_screener', 'candidate_ranker')
  ),
  entity_type TEXT NOT NULL CHECK (
    entity_type IN ('job', 'candidate', 'screening_batch', 'ranking_batch')
  ),
  entity_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (
    status IN ('queued', 'running', 'completed', 'failed')
  ),
  model_name TEXT,
  latency_ms INTEGER CHECK (latency_ms IS NULL OR latency_ms >= 0),
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_org_created
  ON public.ai_agent_runs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_agent_runs_org_agent
  ON public.ai_agent_runs(organization_id, agent_name, status);

-- ------------------------------------------------------------------------------
-- 3. Row Level Security (Prepared for Phase 10 Auth)
-- ------------------------------------------------------------------------------
ALTER TABLE public.screening_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_agent_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS screening_results_member_access ON public.screening_results;
CREATE POLICY screening_results_member_access
  ON public.screening_results FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));

DROP POLICY IF EXISTS ai_agent_runs_member_access ON public.ai_agent_runs;
CREATE POLICY ai_agent_runs_member_access
  ON public.ai_agent_runs FOR ALL
  TO authenticated
  USING (public.is_org_member(organization_id))
  WITH CHECK (public.is_org_member(organization_id));
