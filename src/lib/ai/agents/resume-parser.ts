import "server-only";

import { generateValidatedJson } from "@/lib/ai/gemini";
import { RESUME_PARSER_SYSTEM_PROMPT } from "@/lib/ai/prompts/recruitment-prompts";
import {
  ResumeParserOutputSchema,
  type ResumeParserOutput,
} from "@/lib/ai/schemas";

export async function runAiResumeParserAgent(resumeText: string): Promise<{
  parsed: ResumeParserOutput;
  model: string;
  latencyMs: number;
}> {
  const { data, model, latencyMs } = await generateValidatedJson({
    agentLabel: "AI Resume Parser Agent",
    systemPrompt: RESUME_PARSER_SYSTEM_PROMPT,
    userPrompt: `Extract structured candidate details from this resume text:\n\n${resumeText.slice(0, 20000)}`,
    schema: ResumeParserOutputSchema,
  });

  return { parsed: data, model, latencyMs };
}
