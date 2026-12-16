import "server-only";

import { generateValidatedJson } from "@/lib/ai/gemini";
import { RESUME_SCREENING_SYSTEM_PROMPT } from "@/lib/ai/prompts/recruitment-prompts";
import {
  ResumeScreeningOutputSchema,
  type ResumeScreeningOutput,
} from "@/lib/ai/schemas";
import type { Candidate, Job } from "@/types/recruitment";

export async function runResumeScreeningAgent(params: {
  job: Job;
  candidate: Candidate;
  resumeText?: string | null;
}): Promise<{
  result: ResumeScreeningOutput;
  model: string;
  latencyMs: number;
}> {
  const { job, candidate, resumeText } = params;

  const jobPayload = {
    title: job.title,
    department: job.department,
    experienceLevel: job.experienceLevel,
    employmentType: job.employmentType,
    description: job.description,
    requiredSkills: job.requiredSkills,
    responsibilities: job.responsibilities,
    qualifications: job.qualifications,
  };

  // Deliberately omit personal identifiers / demographic cues where unnecessary
  const candidatePayload = {
    currentRole: candidate.currentRole,
    totalExperienceYears: candidate.totalExperience,
    profileSummary: candidate.profileSummary,
    skills: candidate.skills,
    education: candidate.education.map((e) => ({
      degree: e.degree,
      fieldOfStudy: e.fieldOfStudy,
      graduationYear: e.graduationYear,
    })),
    certifications: candidate.certifications.map((c) => ({
      name: c.name,
      issuingOrganization: c.issuingOrganization,
      year: c.year,
    })),
    resumeTextExcerpt: resumeText ? resumeText.slice(0, 16000) : null,
  };

  const userPrompt = `Evaluate candidate alignment for the job below.\n\nJOB REQUIREMENTS:\n${JSON.stringify(
    jobPayload,
    null,
    2
  )}\n\nCANDIDATE EVIDENCE:\n${JSON.stringify(candidatePayload, null, 2)}`;

  const { data, model, latencyMs } = await generateValidatedJson({
    agentLabel: "Resume Screening Agent",
    systemPrompt: RESUME_SCREENING_SYSTEM_PROMPT,
    userPrompt,
    schema: ResumeScreeningOutputSchema,
  });

  return { result: data, model, latencyMs };
}
