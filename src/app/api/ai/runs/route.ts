import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { screeningDatabase } from "@/services/screening.database";

export async function GET() {
  try {
    const runs = await screeningDatabase.listAgentRuns(30);
    return NextResponse.json({ runs });
  } catch (error) {
    return handleApiError(error);
  }
}
