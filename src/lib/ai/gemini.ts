import "server-only";

import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { isConfiguredValue } from "@/lib/supabase/config";

export type AiErrorCode =
  | "AI_NOT_CONFIGURED"
  | "AI_AUTH_ERROR"
  | "AI_QUOTA_EXCEEDED"
  | "AI_INVALID_OUTPUT"
  | "AI_PROVIDER_ERROR";

export class AiAgentError extends Error {
  readonly code: AiErrorCode;
  readonly statusCode: number;
  readonly setupSteps: string[];

  constructor(
    code: AiErrorCode,
    message: string,
    statusCode: number,
    setupSteps: string[] = []
  ) {
    super(message);
    this.name = "AiAgentError";
    this.code = code;
    this.statusCode = statusCode;
    this.setupSteps = setupSteps;
  }
}

export interface GeminiConfigStatus {
  configured: boolean;
  model: string;
  keyLooksStandardAiStudio: boolean;
  warning: string | null;
}

export function getGeminiModelName(): string {
  return process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
}

export function getGeminiConfigStatus(): GeminiConfigStatus {
  const rawKey = process.env.GEMINI_API_KEY;
  const configured = isConfiguredValue(rawKey);
  const model = getGeminiModelName();
  const trimmedKey = configured ? rawKey.trim() : "";
  const keyLooksStandardAiStudio =
    trimmedKey.startsWith("AIza") || trimmedKey.startsWith("AQ.");

  let warning: string | null = null;
  if (!configured) {
    warning = "GEMINI_API_KEY is not configured in .env.local.";
  } else if (!keyLooksStandardAiStudio) {
    warning =
      "Configured GEMINI_API_KEY does not match typical Google AI Studio key prefixes ('AIza...' or 'AQ...'). If Gemini calls fail with 401/403, replace it with a valid Google AI Studio key.";
  }

  return {
    configured,
    model,
    keyLooksStandardAiStudio,
    warning,
  };
}

function getGeminiClient(): { ai: GoogleGenAI; model: string } {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!isConfiguredValue(apiKey)) {
    throw new AiAgentError(
      "AI_NOT_CONFIGURED",
      "Google Gemini API key (GEMINI_API_KEY) is not configured in server environment variables.",
      503,
      [
        "Create a Gemini API key in Google AI Studio (https://aistudio.google.com/apikey).",
        "Add GEMINI_API_KEY=AIza... to your local .env.local file (server-only, never NEXT_PUBLIC_).",
        "Restart the Next.js development server.",
      ]
    );
  }

  return {
    ai: new GoogleGenAI({ apiKey: apiKey.trim() }),
    model: getGeminiModelName(),
  };
}

function stripJsonCodeFence(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}

export async function generateValidatedJson<T extends z.ZodTypeAny>(params: {
  agentLabel: string;
  systemPrompt: string;
  userPrompt: string;
  schema: T;
}): Promise<{ data: z.infer<T>; model: string; latencyMs: number }> {
  const { ai, model } = getGeminiClient();
  const startedAt = Date.now();

  let rawText: string | undefined;
  try {
    const response = await ai.models.generateContent({
      model,
      contents: params.userPrompt,
      config: {
        systemInstruction: params.systemPrompt,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });
    rawText = response.text;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/api[_ ]?key|unauthenticated|permission|401|403/i.test(message)) {
      throw new AiAgentError(
        "AI_AUTH_ERROR",
        `Gemini API authentication failed for ${params.agentLabel}: ${message}`,
        502,
        [
          "Verify GEMINI_API_KEY in .env.local is a valid Google AI Studio API key (usually starts with 'AIza').",
          "Restart npm run dev after updating .env.local.",
        ]
      );
    }
    if (/quota|rate limit|429/i.test(message)) {
      throw new AiAgentError(
        "AI_QUOTA_EXCEEDED",
        `Gemini API quota or rate limit reached for ${params.agentLabel}. Please retry shortly.`,
        429
      );
    }
    throw new AiAgentError(
      "AI_PROVIDER_ERROR",
      `Gemini request failed for ${params.agentLabel}: ${message}`,
      502
    );
  }

  const latencyMs = Date.now() - startedAt;

  if (!rawText) {
    throw new AiAgentError(
      "AI_INVALID_OUTPUT",
      `${params.agentLabel} returned an empty response from Gemini.`,
      502
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(stripJsonCodeFence(rawText));
  } catch {
    throw new AiAgentError(
      "AI_INVALID_OUTPUT",
      `${params.agentLabel} returned invalid JSON that could not be parsed.`,
      502
    );
  }

  const validated = params.schema.safeParse(parsedJson);
  if (!validated.success) {
    const issueSummary = validated.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join("; ");
    throw new AiAgentError(
      "AI_INVALID_OUTPUT",
      `${params.agentLabel} output failed schema validation (${issueSummary}).`,
      502
    );
  }

  return {
    data: validated.data,
    model,
    latencyMs,
  };
}
