import { NextResponse } from "next/server";
import { getGeminiConfigStatus } from "@/lib/ai/gemini";
import { getServerDatabaseStatus } from "@/lib/supabase/server";

export async function GET() {
  const db = getServerDatabaseStatus();
  const gemini = getGeminiConfigStatus();

  if (db.isProduction) {
    return NextResponse.json({
      ready: false,
      code: "PRODUCTION_AUTH_REQUIRED",
      message:
        "Production AI endpoints are blocked until Phase 10 authentication is implemented.",
      gemini: {
        configured: false,
        model: gemini.model,
        warning: null,
      },
    });
  }

  return NextResponse.json({
    ready: db.readyForDevQueries && gemini.configured,
    code: gemini.configured ? "AI_CONFIGURED" : "AI_NOT_CONFIGURED",
    message: gemini.configured
      ? `Gemini configured (${gemini.model}).`
      : "GEMINI_API_KEY is not configured.",
    gemini,
  });
}
