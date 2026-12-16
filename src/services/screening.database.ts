import "server-only";

import { runCandidateRankingAgent } from "@/lib/ai/agents/candidate-ranker";
import { runJdParserAgent } from "@/lib/ai/agents/jd-parser";
import { runResumeScreeningAgent } from "@/lib/ai/agents/resume-screener";
import { getGeminiModelName } from "@/lib/ai/gemini";
import {
  DatabaseAccessError,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";
import { candidatesDatabase } from "@/services/candidates.database";
import { isUuid, jobsDatabase } from "@/services/jobs.database";
import { resumesDatabase } from "@/services/resumes.database";
import type {
  DbAiAgentRunRow,
  DbScreeningResultRow,
} from "@/types/database";
import type {
  AiAgentName,
  AiAgentRunRecord,
  ParsedJobDescription,
  ScreeningResultRecord,
} from "@/types/recruitment";

function mapScreeningRow(row: DbScreeningResultRow): ScreeningResultRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    jobId: row.job_id,
    candidateId: row.candidate_id,
    resumeId: row.resume_id,
    matchingScore: row.matching_score,
    matchedSkills: row.matched_skills ?? [],
    missingSkills: row.missing_skills ?? [],
    relevantExperience: row.relevant_experience,
    strengths: row.strengths ?? [],
    areasToReview: row.areas_to_review ?? [],
    explanation: row.explanation,
    recruiterOverrideScore: row.recruiter_override_score,
    recruiterOverrideNotes: row.recruiter_override_notes,
    reviewedByHuman: row.reviewed_by_human,
    rankPosition: row.rank_position,
    rankingRationale: row.ranking_rationale,
    modelName: row.model_name,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAgentRunRow(row: DbAiAgentRunRow): AiAgentRunRecord {
  return {
    id: row.id,
    organizationId: row.organization_id,
    agentName: row.agent_name,
    entityType: row.entity_type,
    entityId: row.entity_id,
    status: row.status,
    modelName: row.model_name,
    latencyMs: row.latency_ms,
    errorMessage: row.error_message,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

async function startAgentRunLog(params: {
  agentName: AiAgentName;
  entityType: AiAgentRunRecord["entityType"];
  entityId: string | null;
}): Promise<string | null> {
  try {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();
    const { data } = await supabase
      .from("ai_agent_runs")
      .insert({
        organization_id: organizationId,
        agent_name: params.agentName,
        entity_type: params.entityType,
        entity_id: params.entityId,
        status: "running",
        model_name: getGeminiModelName(),
      })
      .select("id")
      .single();

    return data?.id ?? null;
  } catch {
    return null;
  }
}

async function finishAgentRunLog(params: {
  runId: string | null;
  status: "completed" | "failed";
  modelName?: string;
  latencyMs?: number;
  errorMessage?: string;
}): Promise<void> {
  if (!params.runId) return;
  try {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();
    await supabase
      .from("ai_agent_runs")
      .update({
        status: params.status,
        model_name: params.modelName ?? getGeminiModelName(),
        latency_ms: params.latencyMs ?? null,
        error_message: params.errorMessage ?? null,
        completed_at: new Date().toISOString(),
      })
      .eq("organization_id", organizationId)
      .eq("id", params.runId);
  } catch {
    // Non-fatal logging fallback
  }
}

export const screeningDatabase = {
  async listResults(filters?: {
    jobId?: string;
    candidateId?: string;
  }): Promise<ScreeningResultRecord[]> {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    let query = supabase
      .from("screening_results")
      .select("*")
      .eq("organization_id", organizationId);

    if (filters?.jobId) {
      if (!isUuid(filters.jobId)) return [];
      query = query.eq("job_id", filters.jobId);
    }

    if (filters?.candidateId) {
      if (!isUuid(filters.candidateId)) return [];
      query = query.eq("candidate_id", filters.candidateId);
    }

    const { data, error } = await query
      .order("rank_position", { ascending: true, nullsFirst: false })
      .order("matching_score", { ascending: false });

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch screening results: ${error.message}`,
        500
      );
    }

    return ((data ?? []) as DbScreeningResultRow[]).map(mapScreeningRow);
  },

  async listAgentRuns(limit = 25): Promise<AiAgentRunRecord[]> {
    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const { data, error } = await supabase
      .from("ai_agent_runs")
      .select("*")
      .eq("organization_id", organizationId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to fetch AI agent runs: ${error.message}`,
        500
      );
    }

    return ((data ?? []) as DbAiAgentRunRow[]).map(mapAgentRunRow);
  },

  async screenCandidatesForJob(
    jobId: string,
    candidateIds: string[]
  ): Promise<{
    results: ScreeningResultRecord[];
    failures: { candidateId: string; error: string }[];
  }> {
    if (!isUuid(jobId)) {
      throw new DatabaseAccessError("VALIDATION_ERROR", "Invalid jobId.", 400);
    }

    const uniqueCandidateIds = Array.from(
      new Set(candidateIds.filter(isUuid))
    );
    if (uniqueCandidateIds.length === 0) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Select at least one valid candidate to screen.",
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const job = await jobsDatabase.getJobById(jobId);
    if (!job) {
      throw new DatabaseAccessError("NOT_FOUND", "Job not found.", 404);
    }

    const results: ScreeningResultRecord[] = [];
    const failures: { candidateId: string; error: string }[] = [];

    for (const candidateId of uniqueCandidateIds) {
      const runId = await startAgentRunLog({
        agentName: "resume_screener",
        entityType: "candidate",
        entityId: `${jobId}:${candidateId}`,
      });
      const started = Date.now();

      try {
        const candidate = await candidatesDatabase.getCandidateById(candidateId);
        if (!candidate) {
          throw new Error("Candidate not found in organization.");
        }

        const resumes = await resumesDatabase
          .listByCandidateId(candidateId)
          .catch(() => []);
        const latestCompletedResume = resumes.find(
          (r) => r.parsingStatus === "completed" && Boolean(r.extractedText)
        );

        const aiResponse = await runResumeScreeningAgent({
          job,
          candidate,
          resumeText: latestCompletedResume?.extractedText ?? null,
        });

        const { data: upserted, error: upsertError } = await supabase
          .from("screening_results")
          .upsert(
            {
              organization_id: organizationId,
              job_id: jobId,
              candidate_id: candidateId,
              resume_id: latestCompletedResume?.id ?? null,
              matching_score: aiResponse.result.matching_score,
              matched_skills: aiResponse.result.matched_skills,
              missing_skills: aiResponse.result.missing_skills,
              relevant_experience: aiResponse.result.relevant_experience,
              strengths: aiResponse.result.strengths,
              areas_to_review: aiResponse.result.areas_to_review,
              explanation: aiResponse.result.explanation,
              model_name: aiResponse.model,
            },
            {
              onConflict: "organization_id,job_id,candidate_id",
            }
          )
          .select("*")
          .single();

        if (upsertError || !upserted) {
          throw new Error(
            upsertError?.message ?? "Failed to persist screening result."
          );
        }

        await finishAgentRunLog({
          runId,
          status: "completed",
          modelName: aiResponse.model,
          latencyMs: aiResponse.latencyMs,
        });

        results.push(mapScreeningRow(upserted as DbScreeningResultRow));
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Screening failed.";
        await finishAgentRunLog({
          runId,
          status: "failed",
          latencyMs: Date.now() - started,
          errorMessage: msg,
        });
        failures.push({ candidateId, error: msg });
      }
    }

    return { results, failures };
  },

  async rankCandidatesForJob(jobId: string): Promise<{
    results: ScreeningResultRecord[];
    comparisonSummary: string;
  }> {
    if (!isUuid(jobId)) {
      throw new DatabaseAccessError("VALIDATION_ERROR", "Invalid jobId.", 400);
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const job = await jobsDatabase.getJobById(jobId);
    if (!job) {
      throw new DatabaseAccessError("NOT_FOUND", "Job not found.", 404);
    }

    const existingResults = await this.listResults({ jobId });
    if (existingResults.length === 0) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Screen at least one candidate for this job before running Candidate Ranking.",
        400
      );
    }

    const candidates = await candidatesDatabase.listCandidates();
    const candById = new Map(candidates.map((c) => [c.id, c]));

    const entries = existingResults
      .map((screening) => {
        const candidate = candById.get(screening.candidateId);
        return candidate ? { candidate, screening } : null;
      })
      .filter(
        (
          item
        ): item is {
          candidate: NonNullable<typeof item>["candidate"];
          screening: ScreeningResultRecord;
        } => Boolean(item)
      );

    const runId = await startAgentRunLog({
      agentName: "candidate_ranker",
      entityType: "ranking_batch",
      entityId: jobId,
    });
    const started = Date.now();

    try {
      const { ranking, model, latencyMs } = await runCandidateRankingAgent({
        job,
        entries,
      });

      for (const item of ranking.rankings) {
        await supabase
          .from("screening_results")
          .update({
            rank_position: item.rank_position,
            ranking_rationale: item.ranking_rationale,
          })
          .eq("organization_id", organizationId)
          .eq("job_id", jobId)
          .eq("candidate_id", item.candidate_id);
      }

      await finishAgentRunLog({
        runId,
        status: "completed",
        modelName: model,
        latencyMs,
      });

      const updatedResults = await this.listResults({ jobId });
      return {
        results: updatedResults,
        comparisonSummary: ranking.comparison_summary,
      };
    } catch (err) {
      await finishAgentRunLog({
        runId,
        status: "failed",
        latencyMs: Date.now() - started,
        errorMessage: err instanceof Error ? err.message : "Ranking failed.",
      });
      throw err;
    }
  },

  async updateRecruiterOverride(
    screeningId: string,
    patch: {
      recruiterOverrideScore?: number | null;
      recruiterOverrideNotes?: string | null;
      rankPosition?: number | null;
    }
  ): Promise<ScreeningResultRecord | null> {
    if (!isUuid(screeningId)) return null;

    if (
      patch.recruiterOverrideScore !== undefined &&
      patch.recruiterOverrideScore !== null &&
      (patch.recruiterOverrideScore < 0 || patch.recruiterOverrideScore > 100)
    ) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Override score must be between 0 and 100.",
        400
      );
    }

    const { supabase, organizationId } =
      await resolveDevelopmentTenantContext();

    const updatePayload: Record<string, unknown> = {
      reviewed_by_human: true,
    };

    if (patch.recruiterOverrideScore !== undefined) {
      updatePayload.recruiter_override_score = patch.recruiterOverrideScore;
    }
    if (patch.recruiterOverrideNotes !== undefined) {
      updatePayload.recruiter_override_notes =
        patch.recruiterOverrideNotes?.trim() || null;
    }
    if (patch.rankPosition !== undefined) {
      updatePayload.rank_position = patch.rankPosition;
    }

    const { data, error } = await supabase
      .from("screening_results")
      .update(updatePayload)
      .eq("organization_id", organizationId)
      .eq("id", screeningId)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new DatabaseAccessError(
        "DATABASE_ERROR",
        `Failed to save recruiter review: ${error.message}`,
        500
      );
    }

    return data ? mapScreeningRow(data as DbScreeningResultRow) : null;
  },

  async parseJobDescription(rawText: string): Promise<{
    parsed: ParsedJobDescription;
    model: string;
    latencyMs: number;
  }> {
    await resolveDevelopmentTenantContext();

    if (!rawText || rawText.trim().length < 30) {
      throw new DatabaseAccessError(
        "VALIDATION_ERROR",
        "Please provide at least 30 characters of job description text to parse.",
        400
      );
    }

    const runId = await startAgentRunLog({
      agentName: "jd_parser",
      entityType: "job",
      entityId: null,
    });
    const started = Date.now();

    try {
      const result = await runJdParserAgent(rawText);
      await finishAgentRunLog({
        runId,
        status: "completed",
        modelName: result.model,
        latencyMs: result.latencyMs,
      });
      return result;
    } catch (err) {
      await finishAgentRunLog({
        runId,
        status: "failed",
        latencyMs: Date.now() - started,
        errorMessage: err instanceof Error ? err.message : "JD parse failed.",
      });
      throw err;
    }
  },
};
