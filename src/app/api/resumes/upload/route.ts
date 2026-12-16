import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { resumesDatabase } from "@/services/resumes.database";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const candidateIdEntry = formData.get("candidateId");

    if (!fileEntry || !(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Please attach a PDF file under the 'file' field.", code: "VALIDATION_ERROR" },
        { status: 400 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const fileBuffer = new Uint8Array(arrayBuffer);

    const candidateId =
      typeof candidateIdEntry === "string" && candidateIdEntry.trim()
        ? candidateIdEntry.trim()
        : null;

    const result = await resumesDatabase.uploadAndParseResume({
      fileName: fileEntry.name,
      mimeType: fileEntry.type,
      fileBuffer,
      candidateId,
    });

    return NextResponse.json(result, { status: result.deduplicated ? 200 : 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

