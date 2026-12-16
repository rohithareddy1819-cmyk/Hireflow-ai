import { z } from "zod";

export const JdParserOutputSchema = z.object({
  job_title: z.string().min(1),
  required_skills: z.array(z.string().min(1)).default([]),
  preferred_skills: z.array(z.string().min(1)).default([]),
  experience_required: z.string().default(""),
  responsibilities: z.array(z.string().min(1)).default([]),
  qualifications: z.array(z.string().min(1)).default([]),
  employment_type: z
    .enum(["Full-time", "Part-time", "Contract", "Internship"])
    .default("Full-time"),
});

export type JdParserOutput = z.infer<typeof JdParserOutputSchema>;

export const ResumeParserOutputSchema = z.object({
  candidate_name: z.string().default(""),
  email: z.string().default(""),
  phone: z.string().default(""),
  location: z.string().default(""),
  skills: z.array(z.string().min(1)).default([]),
  experience: z
    .array(
      z.object({
        role: z.string().default(""),
        company: z.string().default(""),
        duration: z.string().default(""),
      })
    )
    .default([]),
  years_of_experience: z.number().min(0).max(60).nullable().default(null),
  education: z
    .array(
      z.object({
        degree: z.string().default(""),
        institution: z.string().default(""),
        field_of_study: z.string().default(""),
        graduation_year: z.number().int().min(1950).max(2100).nullable().default(null),
      })
    )
    .default([]),
  certifications: z
    .array(
      z.object({
        name: z.string().default(""),
        issuing_organization: z.string().default(""),
        year: z.number().int().min(1950).max(2100).nullable().default(null),
      })
    )
    .default([]),
  projects: z.array(z.string()).default([]),
  summary: z.string().default(""),
});

export type ResumeParserOutput = z.infer<typeof ResumeParserOutputSchema>;

export const ResumeScreeningOutputSchema = z.object({
  matching_score: z.number().min(0).max(100).transform((n) => Math.round(n)),
  matched_skills: z.array(z.string()).default([]),
  missing_skills: z.array(z.string()).default([]),
  relevant_experience: z.string().min(1),
  strengths: z.array(z.string()).default([]),
  areas_to_review: z.array(z.string()).default([]),
  explanation: z.string().min(10),
});

export type ResumeScreeningOutput = z.infer<typeof ResumeScreeningOutputSchema>;

export const CandidateRankingOutputSchema = z.object({
  rankings: z
    .array(
      z.object({
        candidate_id: z.string().min(1),
        rank_position: z.number().int().min(1),
        ranking_rationale: z.string().min(5),
      })
    )
    .min(1),
  comparison_summary: z.string().min(5),
});

export type CandidateRankingOutput = z.infer<
  typeof CandidateRankingOutputSchema
>;
