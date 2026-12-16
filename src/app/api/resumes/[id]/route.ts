import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { resumesDatabase } from "@/services/resumes.database";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await resumesDatabase.deleteResume(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Resume not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

