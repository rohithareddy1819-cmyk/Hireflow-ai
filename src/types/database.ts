import type {
  AiAgentName,
  AiAgentRunStatus,
  CandidateSource,
  CandidateStage,
  EmploymentType,
  ExperienceLevel,
  ExtractedResumeData,
  JobStatus,
  ResumeParsingStatus,
  SalaryCurrency,
  WorkplaceType,
} from "@/types/recruitment";

export type OrganizationMemberRole =
  | "owner"
  | "admin"
  | "recruiter"
  | "hiring_manager";

export interface DbOrganizationRow {
  id: string;
  name: string;
  slug: string;
  created_at: string;
  updated_at: string;
}

export interface DbOrganizationMemberRow {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrganizationMemberRole;
  created_at: string;
}

export interface DbJobRow {
  id: string;
  organization_id: string;
  legacy_client_id: string | null;
  title: string;
  department: string;
  location: string;
  employment_type: EmploymentType;
  workplace_type: WorkplaceType;
  experience_level: ExperienceLevel;
  minimum_salary: number | null;
  maximum_salary: number | null;
  salary_currency: SalaryCurrency;
  description: string;
  responsibilities: string[];
  required_skills: string[];
  qualifications: string[];
  status: JobStatus;
  openings: number;
  closing_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbCandidateRow {
  id: string;
  organization_id: string;
  legacy_client_id: string | null;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  location: string;
  profile_summary: string;
  current_title: string;
  current_company: string;
  total_experience: number;
  skills: string[];
  stage: CandidateStage;
  source: CandidateSource;
  applied_at: string;
  created_at: string;
  updated_at: string;
}

export interface DbCandidateJobRow {
  id: string;
  organization_id: string;
  candidate_id: string;
  job_id: string;
  created_at: string;
}

export interface DbEducationRow {
  id: string;
  candidate_id: string;
  degree: string;
  institution: string;
  graduation_year: number;
  field_of_study: string;
  created_at: string;
}

export interface DbCertificationRow {
  id: string;
  candidate_id: string;
  name: string;
  issuing_organization: string;
  year: number;
  created_at: string;
}

export interface DbResumeRow {
  id: string;
  organization_id: string;
  candidate_id: string | null;
  storage_bucket: string;
  storage_path: string;
  original_filename: string;
  mime_type: "application/pdf";
  file_size: number;
  file_sha256: string;
  parsing_status: ResumeParsingStatus;
  parsing_error: string | null;
  page_count: number | null;
  extracted_text: string | null;
  extracted_data: ExtractedResumeData | null;
  uploaded_at: string;
  created_at: string;
  updated_at: string;
}

export interface DbScreeningResultRow {
  id: string;
  organization_id: string;
  job_id: string;
  candidate_id: string;
  resume_id: string | null;
  matching_score: number;
  matched_skills: string[];
  missing_skills: string[];
  relevant_experience: string;
  strengths: string[];
  areas_to_review: string[];
  explanation: string;
  recruiter_override_score: number | null;
  recruiter_override_notes: string | null;
  reviewed_by_human: boolean;
  rank_position: number | null;
  ranking_rationale: string | null;
  model_name: string;
  created_at: string;
  updated_at: string;
}

export interface DbAiAgentRunRow {
  id: string;
  organization_id: string;
  agent_name: AiAgentName;
  entity_type: "job" | "candidate" | "screening_batch" | "ranking_batch";
  entity_id: string | null;
  status: AiAgentRunStatus;
  model_name: string | null;
  latency_ms: number | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

