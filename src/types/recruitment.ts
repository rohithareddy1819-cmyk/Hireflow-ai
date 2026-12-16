export type DateRangeKey = "7d" | "30d" | "90d" | "year";

export type JobStatus = "draft" | "active" | "paused" | "closed";

export type WorkplaceType = "On-site" | "Hybrid" | "Remote";

export type EmploymentType =
  | "Full-time"
  | "Part-time"
  | "Contract"
  | "Internship";

export type ExperienceLevel =
  | "Entry-level"
  | "Mid-level"
  | "Senior"
  | "Lead"
  | "Executive";

export type SalaryCurrency = "USD" | "EUR" | "GBP" | "INR" | "CAD";

export interface Job {
  id: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  experienceLevel: ExperienceLevel;
  minimumSalary: number | null;
  maximumSalary: number | null;
  salaryCurrency: SalaryCurrency;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  qualifications: string[];
  status: JobStatus;
  openings: number;
  applicationsCount: number;
  shortlistedCount: number;
  createdAt: string;
  updatedAt: string;
  closingDate: string | null;
}

export type JobFormInput = {
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  workplaceType: WorkplaceType;
  experienceLevel: ExperienceLevel;
  minimumSalary: number | null;
  maximumSalary: number | null;
  salaryCurrency: SalaryCurrency;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  qualifications: string[];
  status: JobStatus;
  openings: number;
  closingDate: string | null;
};

export type SampleJobItem = Job;

export type CandidateStage =
  | "applied"
  | "screening"
  | "shortlisted"
  | "interview"
  | "offered"
  | "hired"
  | "rejected";

export type CandidateSource =
  | "Direct Application"
  | "LinkedIn"
  | "Referral"
  | "Job Board"
  | "Agency"
  | "Other";

export interface Education {
  id: string;
  degree: string;
  institution: string;
  graduationYear: number;
  fieldOfStudy: string;
}

export interface Certification {
  id: string;
  name: string;
  issuingOrganization: string;
  year: number;
}

export interface Candidate {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  profileSummary: string;
  currentRole: string;
  currentCompany: string;
  totalExperience: number;
  skills: string[];
  education: Education[];
  certifications: Certification[];
  linkedJobIds: string[];
  stage: CandidateStage;
  source: CandidateSource;
  appliedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type CandidateFormInput = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  profileSummary: string;
  currentRole: string;
  currentCompany: string;
  totalExperience: number;
  skills: string[];
  education: Education[];
  certifications: Certification[];
  linkedJobIds: string[];
  stage: CandidateStage;
  source: CandidateSource;
};

export type ResumeParsingStatus =
  | "pending"
  | "completed"
  | "ocr_required"
  | "failed";

export interface ParsedWorkExperience {
  id: string;
  role: string;
  company: string;
  duration: string;
}

export interface ExtractedResumeData {
  fullName: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  location: string;
  currentRole: string;
  currentCompany: string;
  totalExperience: number | null;
  profileSummary: string;
  skills: string[];
  education: Education[];
  certifications: Certification[];
  workExperience: ParsedWorkExperience[];
  warnings: string[];
}

export interface ResumeRecord {
  id: string;
  organizationId: string;
  candidateId: string | null;
  storageBucket: string;
  storagePath: string;
  originalFilename: string;
  mimeType: "application/pdf";
  fileSize: number;
  fileSha256: string;
  parsingStatus: ResumeParsingStatus;
  parsingError: string | null;
  pageCount: number | null;
  extractedText: string | null;
  extractedData: ExtractedResumeData | null;
  uploadedAt: string;
  createdAt: string;
  updatedAt: string;
}

export type AiAgentName =
  | "jd_parser"
  | "resume_parser"
  | "resume_screener"
  | "candidate_ranker";

export type AiAgentRunStatus = "queued" | "running" | "completed" | "failed";

export interface ParsedJobDescription {
  job_title: string;
  required_skills: string[];
  preferred_skills: string[];
  experience_required: string;
  responsibilities: string[];
  qualifications: string[];
  employment_type: EmploymentType;
}

export interface ScreeningResultRecord {
  id: string;
  organizationId: string;
  jobId: string;
  candidateId: string;
  resumeId: string | null;
  matchingScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  relevantExperience: string;
  strengths: string[];
  areasToReview: string[];
  explanation: string;
  recruiterOverrideScore: number | null;
  recruiterOverrideNotes: string | null;
  reviewedByHuman: boolean;
  rankPosition: number | null;
  rankingRationale: string | null;
  modelName: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiAgentRunRecord {
  id: string;
  organizationId: string;
  agentName: AiAgentName;
  entityType: "job" | "candidate" | "screening_batch" | "ranking_batch";
  entityId: string | null;
  status: AiAgentRunStatus;
  modelName: string | null;
  latencyMs: number | null;
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export type TrendDirection = "up" | "down" | "neutral";

export interface DashboardStatItem {
  id: string;
  label: string;
  value: number;
  previousValue: number;
  changeLabel: string;
  trendDirection: TrendDirection;
  comparisonText: string;
  description: string;
  iconKey:
    | "briefcase"
    | "folder-check"
    | "users"
    | "check-circle"
    | "calendar"
    | "award";
}

export interface PipelineStageItem {
  stage: CandidateStage;
  label: string;
  count: number;
  percentage: number;
  conversionHint: string;
  colorClass: string;
  barColorHex: string;
}

export interface ApplicationTrendPoint {
  label: string;
  fullDateLabel: string;
  applications: number;
  shortlisted: number;
}

export type ActivityCategory =
  | "candidate_applied"
  | "screening_completed"
  | "candidate_shortlisted"
  | "interview_scheduled"
  | "job_published"
  | "candidate_hired";

export interface SampleActivityItem {
  id: string;
  title: string;
  description: string;
  relatedEntity: string;
  timestampLabel: string;
  category: ActivityCategory;
}

export interface SampleNotificationItem {
  id: string;
  title: string;
  detail: string;
  timeAgo: string;
  unread: boolean;
}

export interface DateRangeDashboardData {
  range: DateRangeKey;
  rangeLabel: string;
  stats: DashboardStatItem[];
  pipeline: PipelineStageItem[];
  applicationTrend: ApplicationTrendPoint[];
}

export interface DashboardPreviewPayload {
  isSampleData: true;
  notice: string;
  dateRanges: Record<DateRangeKey, DateRangeDashboardData>;
  recentJobs: Job[];
  recentCandidates: Candidate[];
  recentActivity: SampleActivityItem[];
  notifications: SampleNotificationItem[];
}
