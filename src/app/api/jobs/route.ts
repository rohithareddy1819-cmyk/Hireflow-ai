import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { jobsDatabase } from "@/services/jobs.database";
import type { JobFormInput } from "@/types/recruitment";

export async function GET() {
  try {
    const jobs = await jobsDatabase.listJobs();
    return NextResponse.json({ jobs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as JobFormInput;
    const job = await jobsDatabase.createJob(body);
    return NextResponse.json({ job }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

