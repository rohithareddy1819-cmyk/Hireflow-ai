"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { DeleteJobDialog } from "@/components/jobs/delete-job-dialog";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { JOB_STATUS_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { formatSalaryRange, formatShortDate } from "@/lib/validators/job";
import {
  ApiClientError,
  candidatesApi,
  jobsApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { Candidate, Job, JobStatus } from "@/types/recruitment";

export function JobDetailsView({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [job, setJob] = React.useState<Job | null>(null);
  const [linkedCandidates, setLinkedCandidates] = React.useState<Candidate[]>(
    []
  );
  const [loading, setLoading] = React.useState(true);
  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [showDelete, setShowDelete] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const loadJobDetails = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [foundJob, cands] = await Promise.all([
        jobsApi.getJobById(jobId),
        candidatesApi.getCandidatesByJobId(jobId),
      ]);
      setJob(foundJob);
      setLinkedCandidates(cands);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load job details from Supabase." });
      }
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  React.useEffect(() => {
    void loadJobDetails();
  }, [loadJobDetails]);

  const handleStatusChange = async (nextStatus: JobStatus) => {
    if (!job || job.status === nextStatus) return;
    try {
      const updated = await jobsApi.updateJobStatus(job.id, nextStatus);
      setJob(updated);
      setStatusMessage(`Status updated to "${nextStatus}".`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to update status."
      );
    }
  };

  const handleConfirmDelete = async (target: Job) => {
    try {
      await jobsApi.deleteJob(target.id);
      setShowDelete(false);
      router.push("/dashboard/jobs");
    } catch (err) {
      setShowDelete(false);
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to delete job."
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-64 w-full" />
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
          onRetry={() => void loadJobDetails()}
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
          description={`No job with ID "${jobId}" exists in your Supabase workspace. It may have been deleted or the URL is invalid.`}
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

  const salaryDisplay =
    formatSalaryRange(
      job.minimumSalary,
      job.maximumSalary,
      job.salaryCurrency
    ) ?? "Compensation not specified";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/jobs"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Management
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="details-status-select"
              className="text-xs font-medium text-muted-foreground"
            >
              Status:
            </label>
            <select
              id="details-status-select"
              value={job.status}
              onChange={(e) =>
                void handleStatusChange(e.target.value as JobStatus)
              }
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {JOB_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={`/dashboard/jobs/${job.id}/edit`}
            className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Job
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDelete(true)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-700 dark:text-emerald-300 sm:text-sm"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Summary Header Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {job.title}
                </h1>
                <JobStatusBadge status={job.status} />
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span>{job.department}</span>
                <span>&middot;</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {job.location} ({job.workplaceType})
                </span>
                <span>&middot;</span>
                <span>{job.employmentType}</span>
                <span>&middot;</span>
                <span>{job.experienceLevel}</span>
              </p>
            </div>

            <Badge variant="outline" className="font-mono text-[11px]">
              ID: {job.id}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Compensation</p>
            <p className="mt-1 font-mono text-sm font-semibold text-foreground">
              {salaryDisplay}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">
              Headcount &amp; Pipeline
            </p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-foreground">
              <Users className="h-4 w-4 text-brand-indigo" />
              <span>
                {job.openings} {job.openings === 1 ? "opening" : "openings"}{" "}
                &middot; {linkedCandidates.length}{" "}
                {linkedCandidates.length === 1 ? "candidate" : "candidates"}
              </span>
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">
              Created &amp; Updated
            </p>
            <p className="mt-1 text-xs font-medium text-foreground">
              Created {formatShortDate(job.createdAt)}
            </p>
            <p className="text-xs text-muted-foreground">
              Updated {formatShortDate(job.updatedAt)}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Closing Date</p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
              <Calendar className="h-4 w-4 text-brand-indigo" />
              <span>
                {job.closingDate
                  ? formatShortDate(job.closingDate)
                  : "No closing date"}
              </span>
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Description + Details */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Role Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {job.description}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Key Responsibilities</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm text-foreground/90">
                {job.responsibilities.map((item, idx) => (
                  <li key={`${idx}-${item}`}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Qualifications</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-2 pl-5 text-sm text-foreground/90">
                {job.qualifications.map((item, idx) => (
                  <li key={`${idx}-${item}`}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Required Skills</CardTitle>
              <CardDescription>
                Core competencies evaluated for this role.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map((skill) => (
                  <Badge key={skill} variant="indigo">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-base">
                  Candidates ({linkedCandidates.length})
                </CardTitle>
                <CardDescription className="mt-1">
                  Candidates associated with this job posting.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/candidates/new"
                className={cn(
                  buttonVariants({ variant: "outline", size: "sm" }),
                  "h-7 px-2.5 text-xs"
                )}
              >
                Add
              </Link>
            </CardHeader>
            <CardContent>
              {linkedCandidates.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No candidates linked to this role yet.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {linkedCandidates.map((cand) => (
                    <li
                      key={cand.id}
                      className="rounded-lg border border-border bg-muted/20 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/dashboard/candidates/${cand.id}`}
                          className="text-sm font-semibold text-brand-indigo hover:underline"
                        >
                          {getCandidateFullName(cand)}
                        </Link>
                        <CandidateStageBadge stage={cand.stage} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {cand.currentRole} &middot; {cand.totalExperience} yrs
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <DeleteJobDialog
        job={showDelete ? job : null}
        onCancel={() => setShowDelete(false)}
        onConfirm={(j) => void handleConfirmDelete(j)}
      />
    </div>
  );
}
