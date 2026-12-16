"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { CandidateResumesSection } from "@/components/candidates/candidate-resumes-section";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { DeleteCandidateDialog } from "@/components/candidates/delete-candidate-dialog";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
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
import { CANDIDATE_STAGE_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { formatShortDate } from "@/lib/validators/job";
import {
  ApiClientError,
  aiApi,
  candidatesApi,
  jobsApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type {
  Candidate,
  CandidateStage,
  ExtractedResumeData,
  Job,
  ScreeningResultRecord,
} from "@/types/recruitment";

export function CandidateProfileView({ candidateId }: { candidateId: string }) {
  const router = useRouter();
  const [candidate, setCandidate] = React.useState<Candidate | null>(null);
  const [linkedJobs, setLinkedJobs] = React.useState<Job[]>([]);
  const [screeningResults, setScreeningResults] = React.useState<
    ScreeningResultRecord[]
  >([]);
  const [loading, setLoading] = React.useState(true);
  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [showDelete, setShowDelete] = React.useState(false);
  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  const loadProfile = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [found, allJobs, savedScreenings] = await Promise.all([
        candidatesApi.getCandidateById(candidateId),
        jobsApi.listJobs(),
        aiApi.listScreeningResults({ candidateId }).catch(() => []),
      ]);
      setCandidate(found);
      setScreeningResults(savedScreenings);
      if (found) {
        setLinkedJobs(
          allJobs.filter((j) => found.linkedJobIds.includes(j.id))
        );
      } else {
        setLinkedJobs([]);
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load candidate profile." });
      }
    } finally {
      setLoading(false);
    }
  }, [candidateId]);

  React.useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const handleStageChange = async (nextStage: CandidateStage) => {
    if (!candidate || candidate.stage === nextStage) return;
    try {
      const updated = await candidatesApi.updateCandidateStage(
        candidate.id,
        nextStage
      );
      setCandidate(updated);
      setStatusMessage(`Recruitment stage updated to "${nextStage}".`);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to update stage."
      );
    }
  };

  const handleConfirmDelete = async (target: Candidate) => {
    try {
      await candidatesApi.deleteCandidate(target.id);
      setShowDelete(false);
      router.push("/dashboard/candidates");
    } catch (err) {
      setShowDelete(false);
      setStatusMessage(
        err instanceof Error ? err.message : "Failed to delete candidate."
      );
    }
  };

  const handleApplyMissingFieldsFromResume = async (
    extracted: ExtractedResumeData
  ) => {
    if (!candidate) return;
    const existingSkillsLower = new Set(
      candidate.skills.map((s) => s.toLowerCase())
    );
    const mergedSkills = [
      ...candidate.skills,
      ...extracted.skills.filter(
        (s) => !existingSkillsLower.has(s.toLowerCase())
      ),
    ];

    try {
      const updated = await candidatesApi.updateCandidate(candidate.id, {
        firstName: candidate.firstName || extracted.firstName,
        lastName: candidate.lastName || extracted.lastName,
        email: candidate.email || extracted.email,
        phone: candidate.phone || extracted.phone,
        location: candidate.location || extracted.location,
        profileSummary: candidate.profileSummary || extracted.profileSummary,
        currentRole: candidate.currentRole || extracted.currentRole,
        currentCompany: candidate.currentCompany || extracted.currentCompany,
        totalExperience: candidate.totalExperience,
        skills: mergedSkills,
        education:
          candidate.education.length > 0
            ? candidate.education
            : extracted.education,
        certifications:
          candidate.certifications.length > 0
            ? candidate.certifications
            : extracted.certifications,
        linkedJobIds: candidate.linkedJobIds,
        stage: candidate.stage,
        source: candidate.source,
      });
      setCandidate(updated);
      setStatusMessage(
        "Merged missing skills and empty fields from parsed resume without overwriting existing data."
      );
    } catch (err) {
      setStatusMessage(
        err instanceof Error
          ? err.message
          : "Could not apply extracted fields."
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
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
          onRetry={() => void loadProfile()}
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
          description={`No candidate with ID "${candidateId}" exists in your Supabase workspace. It may have been deleted or the URL is invalid.`}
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

  const fullName = getCandidateFullName(candidate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard/candidates"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidates
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <label
              htmlFor="profile-stage-select"
              className="text-xs font-medium text-muted-foreground"
            >
              Stage:
            </label>
            <select
              id="profile-stage-select"
              value={candidate.stage}
              onChange={(e) =>
                void handleStageChange(e.target.value as CandidateStage)
              }
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <Link
            href={`/dashboard/candidates/${candidate.id}/edit`}
            className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Candidate
          </Link>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowDelete(true)}
            className="text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Candidate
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

      {/* Header Summary */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  {fullName}
                </h1>
                <CandidateStageBadge stage={candidate.stage} />
                <Badge variant="outline">{candidate.source}</Badge>
              </div>
              <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <Building2 className="h-4 w-4 text-brand-indigo" />
                  {candidate.currentRole} at {candidate.currentCompany}
                </span>
                <span>&middot;</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {candidate.location}
                </span>
                <span>&middot;</span>
                <span className="font-mono text-xs text-foreground">
                  {candidate.totalExperience}{" "}
                  {candidate.totalExperience === 1 ? "year" : "years"} experience
                </span>
              </p>
            </div>

            <Badge variant="outline" className="font-mono text-[11px]">
              ID: {candidate.id}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Email</p>
            <p className="mt-1 flex items-center gap-1.5 break-all text-xs font-medium text-foreground">
              <Mail className="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              {candidate.email}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Phone</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Phone className="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              {candidate.phone}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Applied Date</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-brand-indigo" />
              {formatShortDate(candidate.appliedAt)}
            </p>
          </div>

          <div className="rounded-lg border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Last Updated</p>
            <p className="mt-1 text-xs font-medium text-foreground">
              {formatShortDate(candidate.updatedAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Body */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Profile Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                {candidate.profileSummary}
              </p>
            </CardContent>
          </Card>

          <CandidateResumesSection
            candidateId={candidate.id}
            onApplyMissingFields={handleApplyMissingFieldsFromResume}
          />

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4 text-brand-indigo" />
                <CardTitle className="text-base">Education History</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {candidate.education.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No education entries recorded.
                </p>
              ) : (
                <ul className="space-y-3">
                  {candidate.education.map((edu) => (
                    <li
                      key={edu.id}
                      className="flex flex-col justify-between gap-1 rounded-lg border border-border bg-muted/20 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {edu.degree} &middot; {edu.fieldOfStudy}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {edu.institution}
                        </p>
                      </div>
                      <Badge variant="outline" className="w-fit font-mono">
                        Class of {edu.graduationYear}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-brand-indigo" />
                <CardTitle className="text-base">Certifications</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              {candidate.certifications.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No certifications recorded.
                </p>
              ) : (
                <ul className="space-y-3">
                  {candidate.certifications.map((cert) => (
                    <li
                      key={cert.id}
                      className="flex flex-col justify-between gap-1 rounded-lg border border-border bg-muted/20 p-3.5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {cert.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {cert.issuingOrganization}
                        </p>
                      </div>
                      <Badge variant="secondary" className="w-fit font-mono">
                        {cert.year}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Skills</CardTitle>
              <CardDescription>
                Self-reported or manually curated candidate skills.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-2">
                {candidate.skills.map((skill) => (
                  <Badge key={skill} variant="indigo">
                    {skill}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-brand-indigo" />
                <CardTitle className="text-base">
                  Associated Jobs ({linkedJobs.length})
                </CardTitle>
              </div>
              <CardDescription>
                Active or historical requisitions linked to this candidate.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {linkedJobs.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  Not associated with any jobs yet. Edit candidate to link jobs.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {linkedJobs.map((job) => (
                    <li
                      key={job.id}
                      className="rounded-lg border border-border bg-muted/20 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/dashboard/jobs/${job.id}`}
                          className="text-sm font-semibold text-brand-indigo hover:underline"
                        >
                          {job.title}
                        </Link>
                        <JobStatusBadge status={job.status} />
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {job.department} &middot; {job.location}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-indigo" />
                <CardTitle className="text-base">
                  Saved AI Screening Results ({screeningResults.length})
                </CardTitle>
              </div>
              <CardDescription>
                Advisory match scores evaluated against open requisitions.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {screeningResults.length === 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs text-muted-foreground">
                    No AI screening runs saved for this candidate yet.
                  </p>
                  <Link
                    href="/dashboard/resume-screening"
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    Open Resume Screening
                  </Link>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {screeningResults.map((res) => {
                    const effectiveScore =
                      res.recruiterOverrideScore ?? res.matchingScore;
                    const jobMatch = linkedJobs.find((j) => j.id === res.jobId);
                    return (
                      <li
                        key={res.id}
                        className="rounded-lg border border-border bg-muted/20 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/dashboard/resume-screening?jobId=${res.jobId}`}
                            className="text-sm font-semibold text-brand-indigo hover:underline"
                          >
                            {jobMatch?.title ?? "Screened Role"}
                          </Link>
                          <Badge variant="indigo" className="font-mono">
                            {effectiveScore}/100
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {res.matchedSkills.length} matched &middot;{" "}
                          {res.missingSkills.length} gaps
                          {res.reviewedByHuman ? " · Human reviewed" : ""}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <DeleteCandidateDialog
        candidate={showDelete ? candidate : null}
        onCancel={() => setShowDelete(false)}
        onConfirm={(c) => void handleConfirmDelete(c)}
      />
    </div>
  );
}
