import { INITIAL_SAMPLE_JOBS } from "@/lib/sample-data";
import type {
  Candidate,
  Job,
  JobFormInput,
  JobStatus,
} from "@/types/recruitment";

const STORAGE_KEY = "hireflow_ai_dev_jobs_v1";
export const JOBS_UPDATED_EVENT = "hireflow:jobs-updated";

const VALID_STATUSES = new Set<JobStatus>([
  "draft",
  "active",
  "paused",
  "closed",
]);

function isValidJobRecord(candidate: unknown): candidate is Job {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    obj.id.length > 0 &&
    typeof obj.title === "string" &&
    typeof obj.department === "string" &&
    typeof obj.location === "string" &&
    typeof obj.status === "string" &&
    VALID_STATUSES.has(obj.status as JobStatus) &&
    typeof obj.openings === "number" &&
    Array.isArray(obj.requiredSkills) &&
    Array.isArray(obj.responsibilities) &&
    Array.isArray(obj.qualifications)
  );
}

function readJobsFromStorage(): Job[] {
  if (typeof window === "undefined") {
    return INITIAL_SAMPLE_JOBS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_JOBS)
      );
      return INITIAL_SAMPLE_JOBS;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_JOBS)
      );
      return INITIAL_SAMPLE_JOBS;
    }

    const validJobs = parsed.filter(isValidJobRecord);
    if (validJobs.length === 0 && parsed.length > 0) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_JOBS)
      );
      return INITIAL_SAMPLE_JOBS;
    }

    return validJobs;
  } catch {
    return INITIAL_SAMPLE_JOBS;
  }
}

function writeJobsToStorage(jobs: Job[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
    window.dispatchEvent(new CustomEvent(JOBS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota / private mode failures safely in dev preview
  }
}

function createJobId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `job-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `job-${Date.now().toString(36)}`;
}

/**
 * Client-side development persistence repository for Jobs.
 * Backed by localStorage seeded with INITIAL_SAMPLE_JOBS.
 * Designed with clean CRUD methods to be replaced by Supabase queries in Phase 5.
 * Note: localStorage is for development preview only and not suitable for production data.
 */
export const jobsRepository = {
  listJobs(): Job[] {
    return readJobsFromStorage();
  },

  getJobById(id: string): Job | null {
    const jobs = readJobsFromStorage();
    return jobs.find((job) => job.id === id) ?? null;
  },

  createJob(input: JobFormInput): Job {
    const now = new Date().toISOString();
    const newJob: Job = {
      id: createJobId(),
      title: input.title.trim(),
      department: input.department.trim(),
      location: input.location.trim(),
      employmentType: input.employmentType,
      workplaceType: input.workplaceType,
      experienceLevel: input.experienceLevel,
      minimumSalary: input.minimumSalary,
      maximumSalary: input.maximumSalary,
      salaryCurrency: input.salaryCurrency,
      description: input.description.trim(),
      responsibilities: input.responsibilities
        .map((r) => r.trim())
        .filter(Boolean),
      requiredSkills: input.requiredSkills
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: input.qualifications
        .map((q) => q.trim())
        .filter(Boolean),
      status: input.status,
      openings: input.openings,
      applicationsCount: 0,
      shortlistedCount: 0,
      createdAt: now,
      updatedAt: now,
      closingDate: input.closingDate || null,
    };

    const existing = readJobsFromStorage();
    const next = [newJob, ...existing];
    writeJobsToStorage(next);
    return newJob;
  },

  updateJob(id: string, input: JobFormInput): Job | null {
    const existing = readJobsFromStorage();
    const target = existing.find((j) => j.id === id);
    if (!target) return null;

    const updated: Job = {
      ...target,
      title: input.title.trim(),
      department: input.department.trim(),
      location: input.location.trim(),
      employmentType: input.employmentType,
      workplaceType: input.workplaceType,
      experienceLevel: input.experienceLevel,
      minimumSalary: input.minimumSalary,
      maximumSalary: input.maximumSalary,
      salaryCurrency: input.salaryCurrency,
      description: input.description.trim(),
      responsibilities: input.responsibilities
        .map((r) => r.trim())
        .filter(Boolean),
      requiredSkills: input.requiredSkills
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: input.qualifications
        .map((q) => q.trim())
        .filter(Boolean),
      status: input.status,
      openings: input.openings,
      closingDate: input.closingDate || null,
      updatedAt: new Date().toISOString(),
    };

    const next = existing.map((j) => (j.id === id ? updated : j));
    writeJobsToStorage(next);
    return updated;
  },

  updateJobStatus(id: string, status: JobStatus): Job | null {
    const existing = readJobsFromStorage();
    const target = existing.find((j) => j.id === id);
    if (!target) return null;

    const updated: Job = {
      ...target,
      status,
      updatedAt: new Date().toISOString(),
    };

    const next = existing.map((j) => (j.id === id ? updated : j));
    writeJobsToStorage(next);
    return updated;
  },

  deleteJob(id: string): boolean {
    const existing = readJobsFromStorage();
    const next = existing.filter((j) => j.id !== id);
    if (next.length === existing.length) return false;
    writeJobsToStorage(next);
    return true;
  },

  resetToSeed(): Job[] {
    writeJobsToStorage(INITIAL_SAMPLE_JOBS);
    return INITIAL_SAMPLE_JOBS;
  },

  syncCountsFromCandidates(candidates: Candidate[]): void {
    const existing = readJobsFromStorage();
    const shortlistedStages = new Set([
      "shortlisted",
      "interview",
      "offered",
      "hired",
    ]);

    let changed = false;
    const updated = existing.map((job) => {
      const uniqueLinkedCandidates = new Map<string, Candidate>();
      for (const candidate of candidates) {
        if (candidate.linkedJobIds.includes(job.id)) {
          uniqueLinkedCandidates.set(candidate.id, candidate);
        }
      }

      const applicationsCount = uniqueLinkedCandidates.size;
      let shortlistedCount = 0;
      for (const cand of uniqueLinkedCandidates.values()) {
        if (shortlistedStages.has(cand.stage)) {
          shortlistedCount += 1;
        }
      }

      if (
        job.applicationsCount !== applicationsCount ||
        job.shortlistedCount !== shortlistedCount
      ) {
        changed = true;
        return {
          ...job,
          applicationsCount,
          shortlistedCount,
        };
      }
      return job;
    });

    if (changed) {
      writeJobsToStorage(updated);
    }
  },
};

