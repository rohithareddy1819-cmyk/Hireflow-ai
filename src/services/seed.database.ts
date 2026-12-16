import "server-only";

import {
  INITIAL_SAMPLE_CANDIDATES,
  INITIAL_SAMPLE_JOBS,
} from "@/lib/sample-data";
import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import { candidatesDatabase } from "@/services/candidates.database";
import { jobsDatabase } from "@/services/jobs.database";

export interface SeedResult {
  organizationSlug: string;
  insertedJobs: number;
  skippedJobs: number;
  insertedCandidates: number;
  skippedCandidates: number;
}

/**
 * Safely seeds the active development workspace with synthetic sample data.
 * Uses legacy_client_id to prevent duplicate seeding on repeated calls.
 */
export async function seedDevelopmentDatabase(): Promise<SeedResult> {
  const { supabase, organizationId, organizationSlug } =
    await resolveDevelopmentTenantContext();

  const { data: existingJobs, error: jobsErr } = await supabase
    .from("jobs")
    .select("id, legacy_client_id")
    .eq("organization_id", organizationId)
    .not("legacy_client_id", "is", null);

  if (jobsErr) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to check existing sample jobs: ${jobsErr.message}`,
      500
    );
  }

  const jobUuidByLegacyId = new Map<string, string>();
  for (const row of existingJobs ?? []) {
    if (row.legacy_client_id) {
      jobUuidByLegacyId.set(row.legacy_client_id, row.id);
    }
  }

  let insertedJobs = 0;
  let skippedJobs = 0;

  for (const sampleJob of INITIAL_SAMPLE_JOBS) {
    if (jobUuidByLegacyId.has(sampleJob.id)) {
      skippedJobs += 1;
      continue;
    }

    const created = await jobsDatabase.createJob(
      {
        title: sampleJob.title,
        department: sampleJob.department,
        location: sampleJob.location,
        employmentType: sampleJob.employmentType,
        workplaceType: sampleJob.workplaceType,
        experienceLevel: sampleJob.experienceLevel,
        minimumSalary: sampleJob.minimumSalary,
        maximumSalary: sampleJob.maximumSalary,
        salaryCurrency: sampleJob.salaryCurrency,
        description: sampleJob.description,
        responsibilities: sampleJob.responsibilities,
        requiredSkills: sampleJob.requiredSkills,
        qualifications: sampleJob.qualifications,
        status: sampleJob.status,
        openings: sampleJob.openings,
        closingDate: sampleJob.closingDate,
      },
      { legacyClientId: sampleJob.id }
    );

    jobUuidByLegacyId.set(sampleJob.id, created.id);
    insertedJobs += 1;
  }

  const { data: existingCandidates, error: candErr } = await supabase
    .from("candidates")
    .select("id, legacy_client_id")
    .eq("organization_id", organizationId)
    .not("legacy_client_id", "is", null);

  if (candErr) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to check existing sample candidates: ${candErr.message}`,
      500
    );
  }

  const existingLegacyCandIds = new Set(
    (existingCandidates ?? [])
      .map((c) => c.legacy_client_id)
      .filter((v): v is string => Boolean(v))
  );

  let insertedCandidates = 0;
  let skippedCandidates = 0;

  for (const sampleCand of INITIAL_SAMPLE_CANDIDATES) {
    if (existingLegacyCandIds.has(sampleCand.id)) {
      skippedCandidates += 1;
      continue;
    }

    const mappedJobUuids = sampleCand.linkedJobIds
      .map((legacyId) => jobUuidByLegacyId.get(legacyId))
      .filter((uuid): uuid is string => Boolean(uuid));

    await candidatesDatabase.createCandidate(
      {
        firstName: sampleCand.firstName,
        lastName: sampleCand.lastName,
        email: sampleCand.email,
        phone: sampleCand.phone,
        location: sampleCand.location,
        profileSummary: sampleCand.profileSummary,
        currentRole: sampleCand.currentRole,
        currentCompany: sampleCand.currentCompany,
        totalExperience: sampleCand.totalExperience,
        skills: sampleCand.skills,
        education: sampleCand.education,
        certifications: sampleCand.certifications,
        linkedJobIds: mappedJobUuids,
        stage: sampleCand.stage,
        source: sampleCand.source,
      },
      {
        legacyClientId: sampleCand.id,
        appliedAt: sampleCand.appliedAt,
      }
    );

    insertedCandidates += 1;
  }

  return {
    organizationSlug,
    insertedJobs,
    skippedJobs,
    insertedCandidates,
    skippedCandidates,
  };
}

