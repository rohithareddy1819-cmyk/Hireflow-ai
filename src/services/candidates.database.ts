import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import { validateCandidateInput } from "@/lib/validators/candidate";
import { isUuid } from "@/services/jobs.database";
import type {
  DbCandidateJobRow,
  DbCandidateRow,
  DbCertificationRow,
  DbEducationRow,
} from "@/types/database";
import type {
  Candidate,
  CandidateFormInput,
  CandidateStage,
  Certification,
  Education,
} from "@/types/recruitment";

const VALID_CANDIDATE_STAGES = new Set<CandidateStage>([
  "applied",
  "screening",
  "shortlisted",
  "interview",
  "offered",
  "hired",
  "rejected",
]);

function dedupeJobUuids(ids: string[]): string[] {
  return Array.from(new Set(ids.map((id) => id.trim()).filter(isUuid)));
}

async function hydrateCandidates(
  supabase: SupabaseClient,
  organizationId: string,
  candidateRows: DbCandidateRow[]
): Promise<Candidate[]> {
  if (candidateRows.length === 0) return [];

  const candidateIds = candidateRows.map((c) => c.id);

  const [eduRes, certRes, linkRes] = await Promise.all([
    supabase
      .from("education")
      .select("*")
      .in("candidate_id", candidateIds)
      .order("graduation_year", { ascending: false }),
    supabase
      .from("certifications")
      .select("*")
      .in("candidate_id", candidateIds)
      .order("year", { ascending: false }),
    supabase
      .from("candidate_jobs")
      .select("*")
      .eq("organization_id", organizationId)
      .in("candidate_id", candidateIds),
  ]);

  if (eduRes.error) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to fetch candidate education: ${eduRes.error.message}`,
      500
    );
  }
  if (certRes.error) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to fetch candidate certifications: ${certRes.error.message}`,
      500
    );
  }
  if (linkRes.error) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to fetch candidate job links: ${linkRes.error.message}`,
      500
    );
  }

  const eduByCand = new Map<string, Education[]>();
  for (const row of (eduRes.data ?? []) as DbEducationRow[]) {
    const list = eduByCand.get(row.candidate_id) ?? [];
    list.push({
      id: row.id,
      degree: row.degree,
      institution: row.institution,
      graduationYear: row.graduation_year,
      fieldOfStudy: row.field_of_study,
    });
    eduByCand.set(row.candidate_id, list);
  }

  const certByCand = new Map<string, Certification[]>();
  for (const row of (certRes.data ?? []) as DbCertificationRow[]) {
    const list = certByCand.get(row.candidate_id) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      issuingOrganization: row.issuing_organization,
      year: row.year,
    });
    certByCand.set(row.candidate_id, list);
  }

  const jobsByCand = new Map<string, string[]>();
  for (const row of (linkRes.data ?? []) as DbCandidateJobRow[]) {
    const list = jobsByCand.get(row.candidate_id) ?? [];
    if (!list.includes(row.job_id)) {
      list.push(row.job_id);
    }
    jobsByCand.set(row.candidate_id, list);
  }

  return candidateRows.map((row) => ({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    location: row.location,
    profileSummary: row.profile_summary,
    currentRole: row.current_title,
    currentCompany: row.current_company,
    totalExperience: Number(row.total_experience),
    skills: row.skills ?? [],
    education: eduByCand.get(row.id) ?? [],
    certifications: certByCand.get(row.id) ?? [],
    linkedJobIds: jobsByCand.get(row.id) ?? [],
    stage: row.stage,
    source: row.source,
    appliedAt: row.applied_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export const candidatesDatabase = {
  async listCandidates(): Promise<Candidate[]> {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("organization_id", organizationId)
      .order("applied_at", { ascending: false });

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch candidates: ${error.message}`,
        500
      );
    }

    return hydrateCandidates(
      supabase,
      organizationId,
      (data ?? []) as DbCandidateRow[]
    );
  },

  async getCandidateById(id: string): Promise<Candidate | null> {
    if (!isUuid(id)) {
      return null;
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("organization_id", organizationId)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch candidate: ${error.message}`,
        500
      );
    }

    if (!data) return null;

    const hydrated = await hydrateCandidates(supabase, organizationId, [
      data as DbCandidateRow,
    ]);
    return hydrated[0] ?? null;
  },

  async getCandidatesByJobId(jobId: string): Promise<Candidate[]> {
    if (!isUuid(jobId)) {
      return [];
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data: links, error: linkError } = await supabase
      .from("candidate_jobs")
      .select("candidate_id")
      .eq("organization_id", organizationId)
      .eq("job_id", jobId);

    if (linkError) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch job candidates: ${linkError.message}`,
        500
      );
    }

    const candidateIds = Array.from(
      new Set((links ?? []).map((l) => l.candidate_id))
    );
    if (candidateIds.length === 0) return [];

    const { data: rows, error } = await supabase
      .from("candidates")
      .select("*")
      .eq("organization_id", organizationId)
      .in("id", candidateIds)
      .order("applied_at", { ascending: false });

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch linked candidate profiles: ${error.message}`,
        500
      );
    }

    return hydrateCandidates(
      supabase,
      organizationId,
      (rows ?? []) as DbCandidateRow[]
    );
  },

  async createCandidate(
    input: CandidateFormInput,
    options?: { legacyClientId?: string; appliedAt?: string }
  ): Promise<Candidate> {
    const validation = validateCandidateInput(input);
    if (!validation.valid) {
      const firstError =
        Object.values(validation.errors)[0] ?? "Invalid candidate payload.";
      throw new DatabaseAccessError("VALIDATION_ERROR", firstError, 400);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const cleanedSkills = Array.from(
      new Set(input.skills.map((s) => s.trim()).filter(Boolean))
    );
    const cleanedEducation = input.education.map((e) => ({
      degree: e.degree.trim(),
      institution: e.institution.trim(),
      graduationYear: e.graduationYear,
      fieldOfStudy: e.fieldOfStudy.trim(),
    }));
    const cleanedCerts = input.certifications.map((c) => ({
      name: c.name.trim(),
      issuingOrganization: c.issuingOrganization.trim(),
      year: c.year,
    }));
    const jobIds = dedupeJobUuids(input.linkedJobIds);

    const { data: createdId, error } = await supabase.rpc(
      "create_candidate_with_relations",
      {
        p_organization_id: organizationId,
        p_legacy_client_id: options?.legacyClientId ?? null,
        p_first_name: input.firstName.trim(),
        p_last_name: input.lastName.trim(),
        p_email: input.email.trim(),
        p_phone: input.phone.trim(),
        p_location: input.location.trim(),
        p_profile_summary: input.profileSummary.trim(),
        p_current_title: input.currentRole.trim(),
        p_current_company: input.currentCompany.trim(),
        p_total_experience: input.totalExperience,
        p_skills: cleanedSkills,
        p_stage: input.stage,
        p_source: input.source,
        p_applied_at: options?.appliedAt ?? new Date().toISOString(),
        p_education: cleanedEducation,
        p_certifications: cleanedCerts,
        p_job_ids: jobIds,
      }
    );

    if (error || !createdId) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to create candidate transactionally: ${error?.message ?? "Unknown error"}`,
        500
      );
    }

    const created = await this.getCandidateById(createdId as string);
    if (!created) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        "Candidate was inserted but could not be reloaded.",
        500
      );
    }
    return created;
  },

  async updateCandidate(
    id: string,
    input: CandidateFormInput
  ): Promise<Candidate | null> {
    if (!isUuid(id)) {
      return null;
    }

    const validation = validateCandidateInput(input);
    if (!validation.valid) {
      const firstError =
        Object.values(validation.errors)[0] ?? "Invalid candidate payload.";
      throw new DatabaseAccessError("VALIDATION_ERROR", firstError, 400);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const cleanedSkills = Array.from(
      new Set(input.skills.map((s) => s.trim()).filter(Boolean))
    );
    const cleanedEducation = input.education.map((e) => ({
      degree: e.degree.trim(),
      institution: e.institution.trim(),
      graduationYear: e.graduationYear,
      fieldOfStudy: e.fieldOfStudy.trim(),
    }));
    const cleanedCerts = input.certifications.map((c) => ({
      name: c.name.trim(),
      issuingOrganization: c.issuingOrganization.trim(),
      year: c.year,
    }));
    const jobIds = dedupeJobUuids(input.linkedJobIds);

    const { data: updatedId, error } = await supabase.rpc(
      "update_candidate_with_relations",
      {
        p_organization_id: organizationId,
        p_candidate_id: id,
        p_first_name: input.firstName.trim(),
        p_last_name: input.lastName.trim(),
        p_email: input.email.trim(),
        p_phone: input.phone.trim(),
        p_location: input.location.trim(),
        p_profile_summary: input.profileSummary.trim(),
        p_current_title: input.currentRole.trim(),
        p_current_company: input.currentCompany.trim(),
        p_total_experience: input.totalExperience,
        p_skills: cleanedSkills,
        p_stage: input.stage,
        p_source: input.source,
        p_education: cleanedEducation,
        p_certifications: cleanedCerts,
        p_job_ids: jobIds,
      }
    );

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to update candidate transactionally: ${error.message}`,
        500
      );
    }

    if (!updatedId) return null;
    return this.getCandidateById(updatedId as string);
  },

  async updateCandidateStage(
    id: string,
    stage: CandidateStage
  ): Promise<Candidate | null> {
    if (!isUuid(id)) {
      return null;
    }
    if (!VALID_CANDIDATE_STAGES.has(stage)) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        `Invalid candidate stage "${stage}".`,
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("candidates")
      .update({ stage })
      .eq("organization_id", organizationId)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to update candidate stage: ${error.message}`,
        500
      );
    }

    if (!data) return null;
    return this.getCandidateById(id);
  },

  async deleteCandidate(id: string): Promise<boolean> {
    if (!isUuid(id)) {
      return false;
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("candidates")
      .delete()
      .eq("organization_id", organizationId)
      .eq("id", id)
      .select("id");

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to delete candidate: ${error.message}`,
        500
      );
    }

    return (data?.length ?? 0) > 0;
  },
};

