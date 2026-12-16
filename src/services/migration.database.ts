import "server-only";

import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import { validateCandidateInput } from "@/lib/validators/candidate";
import { validateJobInput } from "@/lib/validators/job";
import { candidatesDatabase } from "@/services/candidates.database";
import { isUuid, jobsDatabase } from "@/services/jobs.database";
import type { Candidate, Job } from "@/types/recruitment";

export type MigrationMode = "skip_existing" | "overwrite_confirmed";

export interface MigrationRequestPayload {
  jobs: Job[];
  candidates: Candidate[];
  mode: MigrationMode;
}

export interface MigrationReport {
  importedJobs: number;
  updatedJobs: number;
  skippedJobs: number;
  failedJobs: number;
  importedCandidates: number;
  updatedCandidates: number;
  skippedCandidates: number;
  failedCandidates: number;
  errors: string[];
}

export async function importLocalStorageExport(
  payload: MigrationRequestPayload
): Promise<MigrationReport> {
  if (!Array.isArray(payload.jobs) || !Array.isArray(payload.candidates)) {
    throw new DatabaseAccessError(
      "VALIDATION_ERROR",
      "Migration payload must include jobs[] and candidates[] arrays.",
      400
    );
  }

  const mode: MigrationMode =
    payload.mode === "overwrite_confirmed"
      ? "overwrite_confirmed"
      : "skip_existing";

  const { supabase, organizationId } =
    await resolveDevelopmentTenantContext();

  const report: MigrationReport = {
    importedJobs: 0,
    updatedJobs: 0,
    skippedJobs: 0,
    failedJobs: 0,
    importedCandidates: 0,
    updatedCandidates: 0,
    skippedCandidates: 0,
    failedCandidates: 0,
    errors: [],
  };

  const { data: existingJobs, error: jobsErr } = await supabase
    .from("jobs")
    .select("id, legacy_client_id")
    .eq("organization_id", organizationId);

  if (jobsErr) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to read existing jobs before migration: ${jobsErr.message}`,
      500
    );
  }

  const jobIdMap = new Map<string, string>();
  const existingJobUuids = new Set<string>();

  for (const row of existingJobs ?? []) {
    existingJobUuids.add(row.id);
    jobIdMap.set(row.id, row.id);
    if (row.legacy_client_id) {
      jobIdMap.set(row.legacy_client_id, row.id);
    }
  }

  for (const rawJob of payload.jobs) {
    const input = {
      title: rawJob.title ?? "",
      department: rawJob.department ?? "",
      location: rawJob.location ?? "",
      employmentType: rawJob.employmentType,
      workplaceType: rawJob.workplaceType,
      experienceLevel: rawJob.experienceLevel,
      minimumSalary: rawJob.minimumSalary ?? null,
      maximumSalary: rawJob.maximumSalary ?? null,
      salaryCurrency: rawJob.salaryCurrency ?? "USD",
      description: rawJob.description ?? "",
      responsibilities: Array.isArray(rawJob.responsibilities)
        ? rawJob.responsibilities
        : [],
      requiredSkills: Array.isArray(rawJob.requiredSkills)
        ? rawJob.requiredSkills
        : [],
      qualifications: Array.isArray(rawJob.qualifications)
        ? rawJob.qualifications
        : [],
      status: rawJob.status ?? "draft",
      openings: Number(rawJob.openings ?? 1),
      closingDate: rawJob.closingDate ?? null,
    };

    const validation = validateJobInput(input);
    if (!validation.valid) {
      report.failedJobs += 1;
      report.errors.push(
        `Job "${rawJob.title || rawJob.id}" failed validation: ${Object.values(validation.errors)[0]}`
      );
      continue;
    }

    const matchedUuid =
      jobIdMap.get(rawJob.id) ??
      (isUuid(rawJob.id) && existingJobUuids.has(rawJob.id)
        ? rawJob.id
        : undefined);

    try {
      if (matchedUuid) {
        if (mode === "overwrite_confirmed") {
          await jobsDatabase.updateJob(matchedUuid, input);
          report.updatedJobs += 1;
        } else {
          report.skippedJobs += 1;
        }
        jobIdMap.set(rawJob.id, matchedUuid);
      } else {
        const created = await jobsDatabase.createJob(input, {
          id: isUuid(rawJob.id) ? rawJob.id : undefined,
          legacyClientId: rawJob.id,
        });
        jobIdMap.set(rawJob.id, created.id);
        report.importedJobs += 1;
      }
    } catch (err) {
      report.failedJobs += 1;
      report.errors.push(
        `Job "${rawJob.title || rawJob.id}" failed: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  }

  const { data: existingCands, error: candsErr } = await supabase
    .from("candidates")
    .select("id, legacy_client_id")
    .eq("organization_id", organizationId);

  if (candsErr) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to read existing candidates before migration: ${candsErr.message}`,
      500
    );
  }

  const candIdMap = new Map<string, string>();
  const existingCandUuids = new Set<string>();

  for (const row of existingCands ?? []) {
    existingCandUuids.add(row.id);
    candIdMap.set(row.id, row.id);
    if (row.legacy_client_id) {
      candIdMap.set(row.legacy_client_id, row.id);
    }
  }

  for (const rawCand of payload.candidates) {
    const mappedJobIds = Array.from(
      new Set(
        (rawCand.linkedJobIds ?? [])
          .map((id) => jobIdMap.get(id) ?? (isUuid(id) ? id : null))
          .filter((v): v is string => Boolean(v))
      )
    );

    const input = {
      firstName: rawCand.firstName ?? "",
      lastName: rawCand.lastName ?? "",
      email: rawCand.email ?? "",
      phone: rawCand.phone ?? "",
      location: rawCand.location ?? "",
      profileSummary: rawCand.profileSummary ?? "",
      currentRole: rawCand.currentRole ?? "",
      currentCompany: rawCand.currentCompany ?? "",
      totalExperience: Number(rawCand.totalExperience ?? 0),
      skills: Array.isArray(rawCand.skills) ? rawCand.skills : [],
      education: Array.isArray(rawCand.education) ? rawCand.education : [],
      certifications: Array.isArray(rawCand.certifications)
        ? rawCand.certifications
        : [],
      linkedJobIds: mappedJobIds,
      stage: rawCand.stage ?? "applied",
      source: rawCand.source ?? "Direct Application",
    };

    const validation = validateCandidateInput(input);
    if (!validation.valid) {
      report.failedCandidates += 1;
      report.errors.push(
        `Candidate "${rawCand.firstName} ${rawCand.lastName}" failed validation: ${Object.values(validation.errors)[0]}`
      );
      continue;
    }

    const matchedUuid =
      candIdMap.get(rawCand.id) ??
      (isUuid(rawCand.id) && existingCandUuids.has(rawCand.id)
        ? rawCand.id
        : undefined);

    try {
      if (matchedUuid) {
        if (mode === "overwrite_confirmed") {
          await candidatesDatabase.updateCandidate(matchedUuid, input);
          report.updatedCandidates += 1;
        } else {
          report.skippedCandidates += 1;
        }
      } else {
        const created = await candidatesDatabase.createCandidate(input, {
          legacyClientId: rawCand.id,
          appliedAt: rawCand.appliedAt,
        });
        candIdMap.set(rawCand.id, created.id);
        report.importedCandidates += 1;
      }
    } catch (err) {
      report.failedCandidates += 1;
      report.errors.push(
        `Candidate "${rawCand.firstName} ${rawCand.lastName}" failed: ${err instanceof Error ? err.message : "Unknown error"}`
      );
    }
  }

  return report;
}

