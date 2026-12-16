import "server-only";

import { generateValidatedJson } from "@/lib/ai/gemini";
import { CANDIDATE_RANKING_SYSTEM_PROMPT } from "@/lib/ai/prompts/recruitment-prompts";
import {
  CandidateRankingOutputSchema,
  type CandidateRankingOutput,
} from "@/lib/ai/schemas";
import type { Candidate, Job, ScreeningResultRecord } from "@/types/recruitment";

export async function runCandidateRankingAgent(params: {
  job: Job;
  entries: {
    candidate: Candidate;
    screening: ScreeningResultRecord;
  }[];
}): Promise<{
  ranking: CandidateRankingOutput;
  model: string;
  latencyMs: number;
}> {
  const { job, entries } = params;

  const candidateEvidence = entries.map(({ candidate, screening }) => ({
    candidate_id: candidate.id,
    effective_score:
      screening.recruiterOverrideScore ?? screening.matchingScore,
    total_experience_years: candidate.totalExperience,
    current_role: candidate.currentRole,
    matched_skills: screening.matchedSkills,
    missing_skills: screening.missingSkills,
    relevant_experience: screening.relevantExperience,
    strengths: screening.strengths,
    areas_to_review: screening.areasToReview,
  }));

  const userPrompt = `Rank these screened candidates for "${job.title}" (${job.experienceLevel}, required skills: ${job.requiredSkills.join(", ")}):\n\n${JSON.stringify(
    candidateEvidence,
    null,
    2
  )}`;

  const { data, model, latencyMs } = await generateValidatedJson({
    agentLabel: "Candidate Ranking Agent",
    systemPrompt: CANDIDATE_RANKING_SYSTEM_PROMPT,
    userPrompt,
    schema: CandidateRankingOutputSchema,
  });

  return { ranking: data, model, latencyMs };
}
