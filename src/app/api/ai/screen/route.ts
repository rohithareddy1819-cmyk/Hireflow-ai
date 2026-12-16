import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { assertDevelopmentDatabaseAccess } from "@/lib/supabase/server";
import { screeningDatabase } from "@/services/screening.database";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId") ?? undefined;
    const candidateId = searchParams.get("candidateId") ?? undefined;

    const results = await screeningDatabase.listResults({ jobId, candidateId });
    return NextResponse.json({ results });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    assertDevelopmentDatabaseAccess();
    const body = (await request.json()) as {
      jobId?: string;
      candidateIds?: string[];
    };

    if (!body.jobId || !Array.isArray(body.candidateIds)) {
      return NextResponse.json(
        {
          error: "jobId and candidateIds[] are required.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const outcome = await screeningDatabase.screenCandidatesForJob(
      body.jobId,
      body.candidateIds
    );
    return NextResponse.json(outcome);
  } catch (error) {
    return handleApiError(error);
  }
}
