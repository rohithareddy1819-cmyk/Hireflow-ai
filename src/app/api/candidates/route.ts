import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { candidatesDatabase } from "@/services/candidates.database";
import type { CandidateFormInput } from "@/types/recruitment";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = searchParams.get("jobId");

    const candidates = jobId
      ? await candidatesDatabase.getCandidatesByJobId(jobId)
      : await candidatesDatabase.listCandidates();

    return NextResponse.json({ candidates });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as CandidateFormInput;
    const candidate = await candidatesDatabase.createCandidate(body);
    return NextResponse.json({ candidate }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

