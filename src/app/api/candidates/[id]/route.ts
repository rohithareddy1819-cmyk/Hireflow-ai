import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { candidatesDatabase } from "@/services/candidates.database";
import type { CandidateFormInput, CandidateStage } from "@/types/recruitment";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const candidate = await candidatesDatabase.getCandidateById(id);
    if (!candidate) {
      return NextResponse.json(
        { error: "Candidate not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ candidate });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<CandidateFormInput> & {
      stageOnly?: boolean;
      stage?: CandidateStage;
    };

    const updated =
      body.stageOnly && body.stage
        ? await candidatesDatabase.updateCandidateStage(id, body.stage)
        : await candidatesDatabase.updateCandidate(
            id,
            body as CandidateFormInput
          );

    if (!updated) {
      return NextResponse.json(
        { error: "Candidate not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ candidate: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await candidatesDatabase.deleteCandidate(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Candidate not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

