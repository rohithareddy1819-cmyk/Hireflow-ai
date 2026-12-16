import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { resumesDatabase } from "@/services/resumes.database";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const candidateId = searchParams.get("candidateId");
    if (!candidateId) {
      return NextResponse.json(
        { error: "candidateId query parameter is required.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const resumes = await resumesDatabase.listByCandidateId(candidateId);
    return NextResponse.json({ resumes });
  } catch (error) {
    return handleApiError(error);
  }
}

