import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { assertDevelopmentDatabaseAccess } from "@/lib/supabase/server";
import { screeningDatabase } from "@/services/screening.database";

export async function POST(request: Request) {
  try {
    assertDevelopmentDatabaseAccess();
    const body = (await request.json()) as { rawJobDescription?: string };
    const result = await screeningDatabase.parseJobDescription(
      body.rawJobDescription ?? ""
    );
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
