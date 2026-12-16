import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { resumesDatabase } from "@/services/resumes.database";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const signed = await resumesDatabase.createSignedDownloadUrl(id, 120);
    return NextResponse.json(signed);
  } catch (error) {
    return handleApiError(error);
  }
}

