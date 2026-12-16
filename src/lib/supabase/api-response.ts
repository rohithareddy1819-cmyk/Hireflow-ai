import "server-only";

import { NextResponse } from "next/server";
import { AiAgentError } from "@/lib/ai/gemini";
import { DatabaseAccessError } from "@/lib/supabase/server";

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof DatabaseAccessError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        setupSteps: error.setupSteps,
      },
      { status: error.statusCode }
    );
  }

  if (error instanceof AiAgentError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        setupSteps: error.setupSteps,
      },
      { status: error.statusCode }
    );
  }

  const message =
    error instanceof Error ? error.message : "Unexpected server error.";
  console.error("[HireFlow API Error]:", message);

  return NextResponse.json(
    {
      error: "An unexpected server error occurred.",
      code: "DATABASE_ERROR",
      setupSteps: [],
    },
    { status: 500 }
  );
}
