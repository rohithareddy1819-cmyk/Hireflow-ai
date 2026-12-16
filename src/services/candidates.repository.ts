import { INITIAL_SAMPLE_CANDIDATES } from "@/lib/sample-data";
import { jobsRepository } from "@/services/jobs.repository";
import type {
  Candidate,
  CandidateFormInput,
  CandidateStage,
} from "@/types/recruitment";

const STORAGE_KEY = "hireflow_ai_dev_candidates_v1";
export const CANDIDATES_UPDATED_EVENT = "hireflow:candidates-updated";

const VALID_STAGES = new Set<CandidateStage>([
  "applied",
  "screening",
  "shortlisted",
  "interview",
  "offered",
  "hired",
  "rejected",
]);

function dedupeIds(ids: string[]): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter(Boolean)));
}

function isValidCandidateRecord(candidate: unknown): candidate is Candidate {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    obj.id.length > 0 &&
    typeof obj.firstName === "string" &&
    typeof obj.lastName === "string" &&
    typeof obj.email === "string" &&
    typeof obj.stage === "string" &&
    VALID_STAGES.has(obj.stage as CandidateStage) &&
    typeof obj.totalExperience === "number" &&
    Array.isArray(obj.skills) &&
    Array.isArray(obj.education) &&
    Array.isArray(obj.certifications) &&
    Array.isArray(obj.linkedJobIds)
  );
}

function readCandidatesFromStorage(): Candidate[] {
  if (typeof window === "undefined") {
    return INITIAL_SAMPLE_CANDIDATES;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_CANDIDATES)
      );
      return INITIAL_SAMPLE_CANDIDATES;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_CANDIDATES)
      );
      return INITIAL_SAMPLE_CANDIDATES;
    }

    const valid = parsed.filter(isValidCandidateRecord).map((c) => ({
      ...c,
      linkedJobIds: dedupeIds(c.linkedJobIds),
    }));

    if (valid.length === 0 && parsed.length > 0) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_SAMPLE_CANDIDATES)
      );
      return INITIAL_SAMPLE_CANDIDATES;
    }

    return valid;
  } catch {
    return INITIAL_SAMPLE_CANDIDATES;
  }
}

function writeCandidatesToStorage(candidates: Candidate[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(candidates));
    jobsRepository.syncCountsFromCandidates(candidates);
    window.dispatchEvent(new CustomEvent(CANDIDATES_UPDATED_EVENT));
  } catch {
    // Ignore storage quota / private mode failures safely in dev preview
  }
}

function createCandidateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `cand-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `cand-${Date.now().toString(36)}`;
}

/**
 * Client-side development persistence repository for Candidates.
 * Backed by localStorage seeded with INITIAL_SAMPLE_CANDIDATES.
 * Synchronizes job application counts via jobsRepository on every mutation.
 * Designed to be replaced by Supabase queries in Phase 5.
 * Note: localStorage is for development preview only and not suitable for production data.
 */
export const candidatesRepository = {
  listCandidates(): Candidate[] {
    return readCandidatesFromStorage();
  },

  getCandidateById(id: string): Candidate | null {
    const candidates = readCandidatesFromStorage();
    return candidates.find((c) => c.id === id) ?? null;
  },

  getCandidatesByJobId(jobId: string): Candidate[] {
    const candidates = readCandidatesFromStorage();
    return candidates.filter((c) => c.linkedJobIds.includes(jobId));
  },

  createCandidate(input: CandidateFormInput): Candidate {
    const now = new Date().toISOString();
    const newCandidate: Candidate = {
      id: createCandidateId(),
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      location: input.location.trim(),
      profileSummary: input.profileSummary.trim(),
      currentRole: input.currentRole.trim(),
      currentCompany: input.currentCompany.trim(),
      totalExperience: input.totalExperience,
      skills: Array.from(
        new Set(input.skills.map((s) => s.trim()).filter(Boolean))
      ),
      education: input.education.map((edu) => ({
        ...edu,
        degree: edu.degree.trim(),
        institution: edu.institution.trim(),
        fieldOfStudy: edu.fieldOfStudy.trim(),
      })),
      certifications: input.certifications.map((cert) => ({
        ...cert,
        name: cert.name.trim(),
        issuingOrganization: cert.issuingOrganization.trim(),
      })),
      linkedJobIds: dedupeIds(input.linkedJobIds),
      stage: input.stage,
      source: input.source,
      appliedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const existing = readCandidatesFromStorage();
    const next = [newCandidate, ...existing];
    writeCandidatesToStorage(next);
    return newCandidate;
  },

  updateCandidate(id: string, input: CandidateFormInput): Candidate | null {
    const existing = readCandidatesFromStorage();
    const target = existing.find((c) => c.id === id);
    if (!target) return null;

    const updated: Candidate = {
      ...target,
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      location: input.location.trim(),
      profileSummary: input.profileSummary.trim(),
      currentRole: input.currentRole.trim(),
      currentCompany: input.currentCompany.trim(),
      totalExperience: input.totalExperience,
      skills: Array.from(
        new Set(input.skills.map((s) => s.trim()).filter(Boolean))
      ),
      education: input.education.map((edu) => ({
        ...edu,
        degree: edu.degree.trim(),
        institution: edu.institution.trim(),
        fieldOfStudy: edu.fieldOfStudy.trim(),
      })),
      certifications: input.certifications.map((cert) => ({
        ...cert,
        name: cert.name.trim(),
        issuingOrganization: cert.issuingOrganization.trim(),
      })),
      linkedJobIds: dedupeIds(input.linkedJobIds),
      stage: input.stage,
      source: input.source,
      updatedAt: new Date().toISOString(),
    };

    const next = existing.map((c) => (c.id === id ? updated : c));
    writeCandidatesToStorage(next);
    return updated;
  },

  updateCandidateStage(id: string, stage: CandidateStage): Candidate | null {
    const existing = readCandidatesFromStorage();
    const target = existing.find((c) => c.id === id);
    if (!target) return null;

    const updated: Candidate = {
      ...target,
      stage,
      updatedAt: new Date().toISOString(),
    };

    const next = existing.map((c) => (c.id === id ? updated : c));
    writeCandidatesToStorage(next);
    return updated;
  },

  deleteCandidate(id: string): boolean {
    const existing = readCandidatesFromStorage();
    const next = existing.filter((c) => c.id !== id);
    if (next.length === existing.length) return false;
    writeCandidatesToStorage(next);
    return true;
  },

  resetToSeed(): Candidate[] {
    writeCandidatesToStorage(INITIAL_SAMPLE_CANDIDATES);
    return INITIAL_SAMPLE_CANDIDATES;
  },
};

