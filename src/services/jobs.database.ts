import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import { validateJobInput } from "@/lib/validators/job";
import type { DbJobRow } from "@/types/database";
import type { Job, JobFormInput, JobStatus } from "@/types/recruitment";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const VALID_JOB_STATUSES = new Set<JobStatus>([
  "draft",
  "active",
  "paused",
  "closed",
]);

const SHORTLISTED_STAGES = new Set([
  "shortlisted",
  "interview",
  "offered",
  "hired",
]);

export function isUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

function mapDbJobRow(
  row: DbJobRow,
  applicationsCount: number,
  shortlistedCount: number
): Job {
  return {
    id: row.id,
    title: row.title,
    department: row.department,
    location: row.location,
    employmentType: row.employment_type,
    workplaceType: row.workplace_type,
    experienceLevel: row.experience_level,
    minimumSalary: row.minimum_salary,
    maximumSalary: row.maximum_salary,
    salaryCurrency: row.salary_currency,
    description: row.description,
    responsibilities: row.responsibilities ?? [],
    requiredSkills: row.required_skills ?? [],
    qualifications: row.qualifications ?? [],
    status: row.status,
    openings: row.openings,
    applicationsCount,
    shortlistedCount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    closingDate: row.closing_date,
  };
}

/**
 * Derives job application and shortlisted counts directly from candidate_jobs + candidates.stage
 * so counts are never stored redundantly or left out of sync.
 */
async function fetchDerivedJobCounts(
  supabase: SupabaseClient,
  organizationId: string,
  jobIds?: string[]
): Promise<Map<string, { applicationsCount: number; shortlistedCount: number }>> {
  const counts = new Map<
    string,
    { applicationsCount: number; shortlistedCount: number }
  >();

  let linkQuery = supabase
    .from("candidate_jobs")
    .select("job_id, candidate_id")
    .eq("organization_id", organizationId);

  if (jobIds && jobIds.length > 0) {
    linkQuery = linkQuery.in("job_id", jobIds);
  }

  const { data: links, error: linkError } = await linkQuery;
  if (linkError) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to compute job application counts: ${linkError.message}`,
      500
    );
  }

  if (!links || links.length === 0) {
    return counts;
  }

  const candidateIds = Array.from(new Set(links.map((l) => l.candidate_id)));
  const { data: candidates, error: candError } = await supabase
    .from("candidates")
    .select("id, stage")
    .eq("organization_id", organizationId)
    .in("id", candidateIds);

  if (candError) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to read candidate stages for counts: ${candError.message}`,
      500
    );
  }

  const stageByCandidateId = new Map<string, string>();
  for (const c of candidates ?? []) {
    stageByCandidateId.set(c.id, c.stage);
  }

  for (const link of links) {
    const entry = counts.get(link.job_id) ?? {
      applicationsCount: 0,
      shortlistedCount: 0,
    };
    entry.applicationsCount += 1;
    const stage = stageByCandidateId.get(link.candidate_id);
    if (stage && SHORTLISTED_STAGES.has(stage)) {
      entry.shortlistedCount += 1;
    }
    counts.set(link.job_id, entry);
  }

  return counts;
}

export const jobsDatabase = {
  async listJobs(): Promise<Job[]> {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: rows, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false });

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch jobs: ${error.message}`,
        500
      );
    }

    const jobRows = (rows ?? []) as DbJobRow[];
    if (jobRows.length === 0) return [];

    const counts = await fetchDerivedJobCounts(
      supabase,
      organizationId,
      jobRows.map((j) => j.id)
    );

    return jobRows.map((row) => {
      const c = counts.get(row.id) ?? {
        applicationsCount: 0,
        shortlistedCount: 0,
      };
      return mapDbJobRow(row, c.applicationsCount, c.shortlistedCount);
    });
  },

  async getJobById(id: string): Promise<Job | null> {
    if (!isUuid(id)) {
      return null;
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: row, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to load job: ${error.message}`,
        500
      );
    }

    if (!row) return null;

    const counts = await fetchDerivedJobCounts(supabase, organizationId, [id]);
    const c = counts.get(id) ?? { applicationsCount: 0, shortlistedCount: 0 };
    return mapDbJobRow(row as DbJobRow, c.applicationsCount, c.shortlistedCount);
  },

  async createJob(
    input: JobFormInput,
    options?: { legacyClientId?: string; id?: string }
  ): Promise<Job> {
    const validation = validateJobInput(input);
    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] ?? "Invalid job payload.";
      throw new DatabaseAccessError("VALIDATION_ERROR", firstError, 400);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const insertPayload: Record<string, unknown> = {
      organization_id: organizationId,
      legacy_client_id: options?.legacyClientId ?? null,
      title: input.title.trim(),
      department: input.department.trim(),
      location: input.location.trim(),
      employment_type: input.employmentType,
      workplace_type: input.workplaceType,
      experience_level: input.experienceLevel,
      minimum_salary: input.minimumSalary,
      maximum_salary: input.maximumSalary,
      salary_currency: input.salaryCurrency,
      description: input.description.trim(),
      responsibilities: input.responsibilities.map((r) => r.trim()).filter(Boolean),
      required_skills: input.requiredSkills.map((s) => s.trim()).filter(Boolean),
      qualifications: input.qualifications.map((q) => q.trim()).filter(Boolean),
      status: input.status,
      openings: input.openings,
      closing_date: input.closingDate || null,
    };

    if (options?.id && isUuid(options.id)) {
      insertPayload.id = options.id;
    }

    const { data: created, error } = await supabase
      .from("jobs")
      .insert(insertPayload)
      .select("*")
      .single();

    if (error || !created) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to create job: ${error?.message ?? "Unknown error"}`,
        500
      );
    }

    return mapDbJobRow(created as DbJobRow, 0, 0);
  },

  async updateJob(id: string, input: JobFormInput): Promise<Job | null> {
    if (!isUuid(id)) {
      return null;
    }

    const validation = validateJobInput(input);
    if (!validation.valid) {
      const firstError = Object.values(validation.errors)[0] ?? "Invalid job payload.";
      throw new DatabaseAccessError("VALIDATION_ERROR", firstError, 400);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: updated, error } = await supabase
      .from("jobs")
      .update({
        title: input.title.trim(),
        department: input.department.trim(),
        location: input.location.trim(),
        employment_type: input.employmentType,
        workplace_type: input.workplaceType,
        experience_level: input.experienceLevel,
        minimum_salary: input.minimumSalary,
        maximum_salary: input.maximumSalary,
        salary_currency: input.salaryCurrency,
        description: input.description.trim(),
        responsibilities: input.responsibilities.map((r) => r.trim()).filter(Boolean),
        required_skills: input.requiredSkills.map((s) => s.trim()).filter(Boolean),
        qualifications: input.qualifications.map((q) => q.trim()).filter(Boolean),
        status: input.status,
        openings: input.openings,
        closing_date: input.closingDate || null,
      })
      .eq("organization_id", organizationId)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to update job: ${error.message}`,
        500
      );
    }

    if (!updated) return null;

    const counts = await fetchDerivedJobCounts(supabase, organizationId, [id]);
    const c = counts.get(id) ?? { applicationsCount: 0, shortlistedCount: 0 };
    return mapDbJobRow(updated as DbJobRow, c.applicationsCount, c.shortlistedCount);
  },

  async updateJobStatus(id: string, status: JobStatus): Promise<Job | null> {
    if (!isUuid(id)) {
      return null;
    }
    if (!VALID_JOB_STATUSES.has(status)) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        `Invalid job status "${status}".`,
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: updated, error } = await supabase
      .from("jobs")
      .update({ status })
      .eq("organization_id", organizationId)
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to update job status: ${error.message}`,
        500
      );
    }

    if (!updated) return null;

    const counts = await fetchDerivedJobCounts(supabase, organizationId, [id]);
    const c = counts.get(id) ?? { applicationsCount: 0, shortlistedCount: 0 };
    return mapDbJobRow(updated as DbJobRow, c.applicationsCount, c.shortlistedCount);
  },

  async deleteJob(id: string): Promise<boolean> {
    if (!isUuid(id)) {
      return false;
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("jobs")
      .delete()
      .eq("organization_id", organizationId)
      .eq("id", id)
      .select("id");

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to delete job: ${error.message}`,
        500
      );
    }

    return (data?.length ?? 0) > 0;
  },
};

