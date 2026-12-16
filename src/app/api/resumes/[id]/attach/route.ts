import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { resumesDatabase } from "@/services/resumes.database";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { candidateId?: string };

    if (!body.candidateId) {
      return NextResponse.json(
        { error: "candidateId is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const resume = await resumesDatabase.attachToCandidate(
      id,
      body.candidateId
    );
    return NextResponse.json({ resume });
  } catch (error) {
    return handleApiError(error);
  }
}

