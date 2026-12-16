import "server-only";

import { generateValidatedJson } from "@/lib/ai/gemini";
import { JD_PARSER_SYSTEM_PROMPT } from "@/lib/ai/prompts/recruitment-prompts";
import { JdParserOutputSchema, type JdParserOutput } from "@/lib/ai/schemas";

export async function runJdParserAgent(rawJobDescription: string): Promise<{
  parsed: JdParserOutput;
  model: string;
  latencyMs: number;
}> {
  const { data, model, latencyMs } = await generateValidatedJson({
    agentLabel: "JD Parser Agent",
    systemPrompt: JD_PARSER_SYSTEM_PROMPT,
    userPrompt: `Parse the following job description:\n\n${rawJobDescription.slice(0, 15000)}`,
    schema: JdParserOutputSchema,
  });

  return { parsed: data, model, latencyMs };
}
