import type { Candidate, Job } from "@/types/recruitment";

const LEGACY_JOBS_STORAGE_KEY = "hireflow_ai_dev_jobs_v1";
const LEGACY_CANDIDATES_STORAGE_KEY = "hireflow_ai_dev_candidates_v1";

export interface LocalStorageSnapshot {
  jobs: Job[];
  candidates: Candidate[];
  hasData: boolean;
}

/**
 * Reads existing Phase 3/4 localStorage records safely without mutating or deleting them.
 */
export function readLocalStorageSnapshot(): LocalStorageSnapshot {
  if (typeof window === "undefined") {
    return { jobs: [], candidates: [], hasData: false };
  }

  let jobs: Job[] = [];
  let candidates: Candidate[] = [];

  try {
    const rawJobs = window.localStorage.getItem(LEGACY_JOBS_STORAGE_KEY);
    if (rawJobs) {
      const parsed: unknown = JSON.parse(rawJobs);
      if (Array.isArray(parsed)) {
        jobs = parsed.filter(
          (item): item is Job =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Job).id === "string" &&
            typeof (item as Job).title === "string"
        );
      }
    }
  } catch {
    jobs = [];
  }

  try {
    const rawCandidates = window.localStorage.getItem(
      LEGACY_CANDIDATES_STORAGE_KEY
    );
    if (rawCandidates) {
      const parsed: unknown = JSON.parse(rawCandidates);
      if (Array.isArray(parsed)) {
        candidates = parsed.filter(
          (item): item is Candidate =>
            Boolean(item) &&
            typeof item === "object" &&
            typeof (item as Candidate).id === "string" &&
            typeof (item as Candidate).firstName === "string"
        );
      }
    }
  } catch {
    candidates = [];
  }

  return {
    jobs,
    candidates,
    hasData: jobs.length > 0 || candidates.length > 0,
  };
}

export function downloadLocalStorageBackupJson(
  snapshot: LocalStorageSnapshot
): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    source: "hireflow-ai-localstorage",
    jobs: snapshot.jobs,
    candidates: snapshot.candidates,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hireflow-localstorage-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

