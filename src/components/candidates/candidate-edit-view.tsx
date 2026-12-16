"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { CandidateForm } from "@/components/candidates/candidate-form";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { ApiClientError, candidatesApi } from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/types/recruitment";

export function CandidateEditView({ candidateId }: { candidateId: string }) {
  const [candidate, setCandidate] = React.useState<Candidate | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);

  const loadCandidate = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const found = await candidatesApi.getCandidateById(candidateId);
      setCandidate(found);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load candidate from Supabase." });
      }
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  React.useEffect(() => {
    void loadCandidate();
  }, [loadCandidate]);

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
          href="/dashboard/candidates"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidates
        </Link>
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadCandidate()}
        />
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="space-y-6">
        <Link
          href="/dashboard/candidates"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidates
        </Link>
        <EmptyState
          icon={Users}
          title="Candidate Not Found"
          description={`Cannot edit candidate "${candidateId}" because it does not exist in your Supabase workspace.`}
          action={
            <Link
              href="/dashboard/candidates"
              className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
            >
              Return to Candidates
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
          href={`/dashboard/candidates/${candidate.id}`}
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-3 -ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidate Profile
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Edit Candidate Profile
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Update details, skills, education, stage, or job associations for{" "}
          <strong className="text-foreground">
            {getCandidateFullName(candidate)}
          </strong>
          .
        </p>
      </div>

      <CandidateForm mode="edit" initialCandidate={candidate} />
    </div>
  );
}
