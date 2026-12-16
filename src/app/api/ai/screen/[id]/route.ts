import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { assertDevelopmentDatabaseAccess } from "@/lib/supabase/server";
import { screeningDatabase } from "@/services/screening.database";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    assertDevelopmentDatabaseAccess();
    const { id } = await context.params;
    const body = (await request.json()) as {
      recruiterOverrideScore?: number | null;
      recruiterOverrideNotes?: string | null;
      rankPosition?: number | null;
    };

    const updated = await screeningDatabase.updateRecruiterOverride(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Screening result not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ result: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
