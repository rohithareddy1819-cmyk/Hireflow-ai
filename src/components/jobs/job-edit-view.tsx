"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Briefcase } from "lucide-react";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { JobForm } from "@/components/jobs/job-form";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiClientError, jobsApi } from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { Job } from "@/types/recruitment";

export function JobEditView({ jobId }: { jobId: string }) {
  const [job, setJob] = React.useState<Job | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);

  const loadJob = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const found = await jobsApi.getJobById(jobId);
      setJob(found);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load job from Supabase." });
      }
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  React.useEffect(() => {
    void loadJob();
  }, [loadJob]);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/jobs"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Management
        </Link>
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadJob()}
        />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/jobs"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Management
        </Link>
        <EmptyState
          icon={Briefcase}
          title="Job Posting Not Found"
          description={`Cannot edit job "${jobId}" because it was not found in your Supabase workspace.`}
          action={
            <Link
              href="/dashboard/jobs"
              className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
            >
              Return to Jobs
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/dashboard/jobs/${job.id}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-3 -ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Details
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Edit Job Posting
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update role details, compensation, skills, or status for{" "}
          <strong className="text-foreground">{job.title}</strong>.
        </p>
      </div>

      <JobForm mode="edit" initialJob={job} />
    </div>
  );
}
