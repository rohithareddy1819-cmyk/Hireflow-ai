import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { seedDevelopmentDatabase } from "@/services/seed.database";

export async function POST() {
  try {
    const result = await seedDevelopmentDatabase();
    return NextResponse.json({ result });
  } catch (error) {
    return handleApiError(error);
  }
}

