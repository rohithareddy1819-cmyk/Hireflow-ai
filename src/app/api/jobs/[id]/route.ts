import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/supabase/api-response";
import { jobsDatabase } from "@/services/jobs.database";
import type { JobFormInput, JobStatus } from "@/types/recruitment";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const job = await jobsDatabase.getJobById(id);
    if (!job) {
      return NextResponse.json(
        { error: "Job not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ job });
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
    const body = (await request.json()) as Partial<JobFormInput> & {
      statusOnly?: boolean;
      status?: JobStatus;
    };

    const updated =
      body.statusOnly && body.status
        ? await jobsDatabase.updateJobStatus(id, body.status)
        : await jobsDatabase.updateJob(id, body as JobFormInput);

    if (!updated) {
      return NextResponse.json(
        { error: "Job not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    return NextResponse.json({ job: updated });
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
    const deleted = await jobsDatabase.deleteJob(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Job not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}

