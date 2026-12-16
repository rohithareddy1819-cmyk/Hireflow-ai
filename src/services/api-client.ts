import type {
  AiAgentRunRecord,
  Candidate,
  CandidateFormInput,
  CandidateStage,
  Job,
  JobFormInput,
  JobStatus,
  ParsedJobDescription,
  ResumeRecord,
  ScreeningResultRecord,
} from "@/types/recruitment";

export const JOBS_UPDATED_EVENT = "hireflow:jobs-updated";
export const CANDIDATES_UPDATED_EVENT = "hireflow:candidates-updated";

export interface ApiErrorPayload {
  error: string;
  code?: string;
  setupSteps?: string[];
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly setupSteps: string[];

  constructor(
    status: number,
    code: string,
    message: string,
    setupSteps: string[] = []
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.setupSteps = setupSteps;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    cache: "no-store",
  });

  const payload = (await response.json().catch(() => ({}))) as Partial<
    ApiErrorPayload & T
  >;

  if (!response.ok) {
    throw new ApiClientError(
      response.status,
      payload.code ?? "REQUEST_FAILED",
      payload.error ?? `Request failed with status ${response.status}.`,
      Array.isArray(payload.setupSteps) ? payload.setupSteps : []
    );
  }

  return payload as T;
}

function notifyJobsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(JOBS_UPDATED_EVENT));
  }
}

function notifyCandidatesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CANDIDATES_UPDATED_EVENT));
  }
}

export const jobsApi = {
  async listJobs(): Promise<Job[]> {
    const data = await requestJson<{ jobs: Job[] }>("/api/jobs");
    return data.jobs;
  },

  async getJobById(id: string): Promise<Job | null> {
    try {
      const data = await requestJson<{ job: Job }>(`/api/jobs/${encodeURIComponent(id)}`);
      return data.job;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return null;
      }
      throw err;
    }
  },

  async createJob(input: JobFormInput): Promise<Job> {
    const data = await requestJson<{ job: Job }>("/api/jobs", {
      method: "POST",
      body: JSON.stringify(input),
    });
    notifyJobsUpdated();
    return data.job;
  },

  async updateJob(id: string, input: JobFormInput): Promise<Job> {
    const data = await requestJson<{ job: Job }>(
      `/api/jobs/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    );
    notifyJobsUpdated();
    return data.job;
  },

  async updateJobStatus(id: string, status: JobStatus): Promise<Job> {
    const data = await requestJson<{ job: Job }>(
      `/api/jobs/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ statusOnly: true, status }),
      }
    );
    notifyJobsUpdated();
    return data.job;
  },

  async deleteJob(id: string): Promise<void> {
    await requestJson<{ deleted: boolean }>(
      `/api/jobs/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    notifyJobsUpdated();
    notifyCandidatesUpdated();
  },
};

export const candidatesApi = {
  async listCandidates(): Promise<Candidate[]> {
    const data = await requestJson<{ candidates: Candidate[] }>(
      "/api/candidates"
    );
    return data.candidates;
  },

  async getCandidatesByJobId(jobId: string): Promise<Candidate[]> {
    const data = await requestJson<{ candidates: Candidate[] }>(
      `/api/candidates?jobId=${encodeURIComponent(jobId)}`
    );
    return data.candidates;
  },

  async getCandidateById(id: string): Promise<Candidate | null> {
    try {
      const data = await requestJson<{ candidate: Candidate }>(
        `/api/candidates/${encodeURIComponent(id)}`
      );
      return data.candidate;
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) {
        return null;
      }
      throw err;
    }
  },

  async createCandidate(input: CandidateFormInput): Promise<Candidate> {
    const data = await requestJson<{ candidate: Candidate }>(
      "/api/candidates",
      {
        method: "POST",
        body: JSON.stringify(input),
      }
    );
    notifyCandidatesUpdated();
    notifyJobsUpdated();
    return data.candidate;
  },

  async updateCandidate(
    id: string,
    input: CandidateFormInput
  ): Promise<Candidate> {
    const data = await requestJson<{ candidate: Candidate }>(
      `/api/candidates/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify(input),
      }
    );
    notifyCandidatesUpdated();
    notifyJobsUpdated();
    return data.candidate;
  },

  async updateCandidateStage(
    id: string,
    stage: CandidateStage
  ): Promise<Candidate> {
    const data = await requestJson<{ candidate: Candidate }>(
      `/api/candidates/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ stageOnly: true, stage }),
      }
    );
    notifyCandidatesUpdated();
    notifyJobsUpdated();
    return data.candidate;
  },

  async deleteCandidate(id: string): Promise<void> {
    await requestJson<{ deleted: boolean }>(
      `/api/candidates/${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    notifyCandidatesUpdated();
    notifyJobsUpdated();
  },
};

export interface DbHealthResponse {
  connected: boolean;
  code: string;
  message: string;
  status: {
    environment: string;
    isProduction: boolean;
    hasPublicUrl?: boolean;
    hasAnonKey?: boolean;
    hasServiceRoleKey?: boolean;
    devTenantAccessEnabled?: boolean;
    readyForDevQueries: boolean;
    organizationSlug?: string;
    missingItems: string[];
  };
  setupSteps: string[];
}

export interface SeedApiResponse {
  result: {
    organizationSlug: string;
    insertedJobs: number;
    skippedJobs: number;
    insertedCandidates: number;
    skippedCandidates: number;
  };
}

export interface MigrationReportResponse {
  report: {
    importedJobs: number;
    updatedJobs: number;
    skippedJobs: number;
    failedJobs: number;
    importedCandidates: number;
    updatedCandidates: number;
    skippedCandidates: number;
    failedCandidates: number;
    errors: string[];
  };
}

export const dbAdminApi = {
  async checkHealth(): Promise<DbHealthResponse> {
    const response = await fetch("/api/health/db", { cache: "no-store" });
    return (await response.json()) as DbHealthResponse;
  },

  async seedSampleData(): Promise<SeedApiResponse["result"]> {
    const data = await requestJson<SeedApiResponse>("/api/seed", {
      method: "POST",
    });
    notifyJobsUpdated();
    notifyCandidatesUpdated();
    return data.result;
  },

  async importLocalStorageData(payload: {
    jobs: Job[];
    candidates: Candidate[];
    mode: "skip_existing" | "overwrite_confirmed";
  }): Promise<MigrationReportResponse["report"]> {
    const data = await requestJson<MigrationReportResponse>(
      "/api/migration/import",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    notifyJobsUpdated();
    notifyCandidatesUpdated();
    return data.report;
  },
};

export const resumesApi = {
  uploadResume(
    file: File,
    candidateId?: string | null,
    onProgress?: (percent: number) => void
  ): Promise<{ resume: ResumeRecord; deduplicated: boolean }> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("file", file);
      if (candidateId) {
        formData.append("candidateId", candidateId);
      }

      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/resumes/upload");

      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable && onProgress) {
          const pct = Math.min(95, Math.round((event.loaded / event.total) * 95));
          onProgress(pct);
        }
      });

      xhr.addEventListener("load", () => {
        if (onProgress) onProgress(100);
        let payload: Record<string, unknown> = {};
        try {
          payload = JSON.parse(xhr.responseText || "{}") as Record<
            string,
            unknown
          >;
        } catch {
          payload = {};
        }

        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(
            payload as unknown as {
              resume: ResumeRecord;
              deduplicated: boolean;
            }
          );
          return;
        }

        reject(
          new ApiClientError(
            xhr.status,
            typeof payload.code === "string" ? payload.code : "UPLOAD_FAILED",
            typeof payload.error === "string"
              ? payload.error
              : `Upload failed with status ${xhr.status}.`,
            Array.isArray(payload.setupSteps)
              ? (payload.setupSteps as string[])
              : []
          )
        );
      });

      xhr.addEventListener("error", () => {
        reject(
          new ApiClientError(
            0,
            "NETWORK_ERROR",
            "Network error occurred while uploading the PDF resume."
          )
        );
      });

      xhr.send(formData);
    });
  },

  async listByCandidateId(candidateId: string): Promise<ResumeRecord[]> {
    const data = await requestJson<{ resumes: ResumeRecord[] }>(
      `/api/resumes?candidateId=${encodeURIComponent(candidateId)}`
    );
    return data.resumes;
  },

  async attachToCandidate(
    resumeId: string,
    candidateId: string
  ): Promise<ResumeRecord> {
    const data = await requestJson<{ resume: ResumeRecord }>(
      `/api/resumes/${encodeURIComponent(resumeId)}/attach`,
      {
        method: "POST",
        body: JSON.stringify({ candidateId }),
      }
    );
    return data.resume;
  },

  async getSignedDownloadUrl(
    resumeId: string
  ): Promise<{ url: string; filename: string; expiresInSeconds: number }> {
    return requestJson<{
      url: string;
      filename: string;
      expiresInSeconds: number;
    }>(`/api/resumes/${encodeURIComponent(resumeId)}/download`);
  },

  async deleteResume(resumeId: string): Promise<void> {
    await requestJson<{ deleted: boolean }>(
      `/api/resumes/${encodeURIComponent(resumeId)}`,
      { method: "DELETE" }
    );
  },
};

export interface AiHealthResponse {
  ready: boolean;
  code: string;
  message: string;
  gemini: {
    configured: boolean;
    model: string;
    keyLooksStandardAiStudio?: boolean;
    warning: string | null;
  };
}

export const aiApi = {
  async getHealth(): Promise<AiHealthResponse> {
    const response = await fetch("/api/ai/health", { cache: "no-store" });
    return (await response.json()) as AiHealthResponse;
  },

  async listScreeningResults(filters?: {
    jobId?: string;
    candidateId?: string;
  }): Promise<ScreeningResultRecord[]> {
    const params = new URLSearchParams();
    if (filters?.jobId) params.set("jobId", filters.jobId);
    if (filters?.candidateId) params.set("candidateId", filters.candidateId);
    const qs = params.toString();
    const data = await requestJson<{ results: ScreeningResultRecord[] }>(
      `/api/ai/screen${qs ? `?${qs}` : ""}`
    );
    return data.results;
  },

  async screenCandidates(
    jobId: string,
    candidateIds: string[]
  ): Promise<{
    results: ScreeningResultRecord[];
    failures: { candidateId: string; error: string }[];
  }> {
    return requestJson<{
      results: ScreeningResultRecord[];
      failures: { candidateId: string; error: string }[];
    }>("/api/ai/screen", {
      method: "POST",
      body: JSON.stringify({ jobId, candidateIds }),
    });
  },

  async rankCandidates(jobId: string): Promise<{
    results: ScreeningResultRecord[];
    comparisonSummary: string;
  }> {
    return requestJson<{
      results: ScreeningResultRecord[];
      comparisonSummary: string;
    }>("/api/ai/rank", {
      method: "POST",
      body: JSON.stringify({ jobId }),
    });
  },

  async saveRecruiterOverride(
    screeningId: string,
    patch: {
      recruiterOverrideScore?: number | null;
      recruiterOverrideNotes?: string | null;
      rankPosition?: number | null;
    }
  ): Promise<ScreeningResultRecord> {
    const data = await requestJson<{ result: ScreeningResultRecord }>(
      `/api/ai/screen/${encodeURIComponent(screeningId)}`,
      {
        method: "PATCH",
        body: JSON.stringify(patch),
      }
    );
    return data.result;
  },

  async parseJobDescription(rawJobDescription: string): Promise<{
    parsed: ParsedJobDescription;
    model: string;
    latencyMs: number;
  }> {
    return requestJson<{
      parsed: ParsedJobDescription;
      model: string;
      latencyMs: number;
    }>("/api/ai/parse-jd", {
      method: "POST",
      body: JSON.stringify({ rawJobDescription }),
    });
  },

  async listAgentRuns(): Promise<AiAgentRunRecord[]> {
    const data = await requestJson<{ runs: AiAgentRunRecord[] }>("/api/ai/runs");
    return data.runs;
  },
};

