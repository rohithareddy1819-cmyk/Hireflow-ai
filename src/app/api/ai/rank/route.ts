import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { assertDevelopmentDatabaseAccess } from "@/lib/supabase/server";
import { screeningDatabase } from "@/services/screening.database";

export async function POST(request: Request) {
  try {
    assertDevelopmentDatabaseAccess();
    const body = (await request.json()) as { jobId?: string };
    if (!body.jobId) {
      return NextResponse.json(
        { error: "jobId is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const outcome = await screeningDatabase.rankCandidatesForJob(body.jobId);
    return NextResponse.json(outcome);
  } catch (error) {
    return handleApiError(error);
  }
}
