import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import {
  importLocalStorageExport,
  type MigrationRequestPayload,
} from "@/services/migration.database";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as MigrationRequestPayload;
    const report = await importLocalStorageExport(body);
    return NextResponse.json({ report });
  } catch (error) {
    return handleApiError(error);
  }
}

