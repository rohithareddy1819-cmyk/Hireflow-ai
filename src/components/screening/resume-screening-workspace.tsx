"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  Award,
  CheckCircle2,
  FileSearch,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CANDIDATE_STAGE_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import {
  aiApi,
  type AiHealthResponse,
  ApiClientError,
  candidatesApi,
  jobsApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type {
  Candidate,
  CandidateStage,
  Job,
  ScreeningResultRecord,
} from "@/types/recruitment";

export function ResumeScreeningWorkspace() {
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [candidates, setCandidates] = React.useState<Candidate[]>([]);
  const [selectedJobId, setSelectedJobId] = React.useState<string>("");
  const [selectedCandidateIds, setSelectedCandidateIds] = React.useState<
    string[]
  >([]);
  const [results, setResults] = React.useState<ScreeningResultRecord[]>([]);
  const [comparisonSummary, setComparisonSummary] = React.useState<
    string | null
  >(null);

  const [aiHealth, setAiHealth] = React.useState<AiHealthResponse | null>(null);
  const [loadingInitial, setLoadingInitial] = React.useState(true);
  const [loadingResults, setLoadingResults] = React.useState(false);
  const [screeningBusy, setScreeningBusy] = React.useState(false);
  const [rankingBusy, setRankingBusy] = React.useState(false);

  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [actionFeedback, setActionFeedback] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [failedCandidateIds, setFailedCandidateIds] = React.useState<string[]>(
    []
  );

  // Per-card local edit state for recruiter override
  const [overrideEdits, setOverrideEdits] = React.useState<
    Record<string, { score: string; notes: string }>
  >({});

  const loadWorkspace = React.useCallback(async () => {
    setLoadingInitial(true);
    setDbError(null);
    try {
      const [jobRows, candRows, health] = await Promise.all([
        jobsApi.listJobs(),
        candidatesApi.listCandidates(),
        aiApi.getHealth(),
      ]);
      setJobs(jobRows);
      setCandidates(candRows);
      setAiHealth(health);

      if (jobRows.length > 0) {
        const defaultJob =
          jobRows.find((j) => j.status === "active") ?? jobRows[0];
        setSelectedJobId((prev) =>
          prev && jobRows.some((j) => j.id === prev) ? prev : defaultJob.id
        );
      }
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({
          message: "Failed to load jobs and candidates for screening.",
        });
      }
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  React.useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const loadJobScreenings = React.useCallback(async (jobId: string) => {
    if (!jobId) {
      setResults([]);
      return;
    }
    setLoadingResults(true);
    try {
      const rows = await aiApi.listScreeningResults({ jobId });
      setResults(rows);
      const nextEdits: Record<string, { score: string; notes: string }> = {};
      for (const r of rows) {
        nextEdits[r.id] = {
          score:
            r.recruiterOverrideScore !== null
              ? String(r.recruiterOverrideScore)
              : "",
          notes: r.recruiterOverrideNotes ?? "",
        };
      }
      setOverrideEdits(nextEdits);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionFeedback({ type: "error", text: err.message });
      }
    } finally {
      setLoadingResults(false);
    }
  }, []);

  React.useEffect(() => {
    if (!selectedJobId) return;
    setComparisonSummary(null);
    setFailedCandidateIds([]);
    const linked = candidates
      .filter((c) => c.linkedJobIds.includes(selectedJobId))
      .map((c) => c.id);
    setSelectedCandidateIds(linked);
    void loadJobScreenings(selectedJobId);
  }, [selectedJobId, candidates, loadJobScreenings]);

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? null;
  const candidateById = React.useMemo(
    () => new Map(candidates.map((c) => [c.id, c])),
    [candidates]
  );

  const toggleCandidate = (candidateId: string) => {
    setSelectedCandidateIds((prev) =>
      prev.includes(candidateId)
        ? prev.filter((id) => id !== candidateId)
        : [...prev, candidateId]
    );
  };

  const handleRunScreening = async (targetIds: string[]) => {
    if (!selectedJobId || targetIds.length === 0) return;
    setScreeningBusy(true);
    setActionFeedback(null);
    setFailedCandidateIds([]);

    try {
      const outcome = await aiApi.screenCandidates(selectedJobId, targetIds);
      await loadJobScreenings(selectedJobId);

      if (outcome.failures.length > 0) {
        setFailedCandidateIds(outcome.failures.map((f) => f.candidateId));
        const firstErr = outcome.failures[0]?.error ?? "Screening error.";
        setActionFeedback({
          type: "error",
          text:
            outcome.results.length > 0
              ? `Screened ${outcome.results.length} candidate(s), but ${outcome.failures.length} failed: ${firstErr}`
              : `Screening failed: ${firstErr}`,
        });
      } else {
        setActionFeedback({
          type: "success",
          text: `Completed AI screening for ${outcome.results.length} candidate(s). Review evidence below.`,
        });
      }
    } catch (err) {
      setActionFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Unexpected error running AI screening.",
      });
    } finally {
      setScreeningBusy(false);
    }
  };

  const handleRunRanking = async () => {
    if (!selectedJobId) return;
    setRankingBusy(true);
    setActionFeedback(null);
    try {
      const outcome = await aiApi.rankCandidates(selectedJobId);
      setResults(outcome.results);
      setComparisonSummary(outcome.comparisonSummary);
      setActionFeedback({
        type: "success",
        text: "Updated transparent candidate ranking based on job-related matching evidence.",
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Failed to rank candidates.",
      });
    } finally {
      setRankingBusy(false);
    }
  };

  const handleSaveOverride = async (screeningId: string) => {
    const edit = overrideEdits[screeningId];
    if (!edit) return;
    const trimmedScore = edit.score.trim();
    const numericScore = trimmedScore === "" ? null : Number(trimmedScore);
    if (
      numericScore !== null &&
      (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100)
    ) {
      setActionFeedback({
        type: "error",
        text: "Override score must be a number between 0 and 100.",
      });
      return;
    }

    try {
      const updated = await aiApi.saveRecruiterOverride(screeningId, {
        recruiterOverrideScore: numericScore,
        recruiterOverrideNotes: edit.notes,
      });
      setResults((prev) =>
        prev.map((r) => (r.id === updated.id ? updated : r))
      );
      setActionFeedback({
        type: "success",
        text: "Saved human recruiter review & override.",
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Could not save recruiter override.",
      });
    }
  };

  const handleStageChange = async (
    candidate: Candidate,
    nextStage: CandidateStage
  ) => {
    if (candidate.stage === nextStage) return;
    try {
      const updated = await candidatesApi.updateCandidateStage(
        candidate.id,
        nextStage
      );
      setCandidates((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      setActionFeedback({
        type: "success",
        text: `Moved ${getCandidateFullName(updated)} to "${nextStage}" stage.`,
      });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text:
          err instanceof ApiClientError
            ? err.message
            : "Failed to update candidate stage.",
      });
    }
  };

  if (loadingInitial) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              AI Resume Screening &amp; Ranking
            </h1>
            <Badge variant="violet">Google Gemini Agents</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Screen candidates against job requirements with evidence-grounded scores, transparent ranking, and human recruiter control.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/ai-agents"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Agent Runs &amp; JD Parser
          </Link>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadWorkspace()}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {dbError && (
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadWorkspace()}
        />
      )}

      {aiHealth?.gemini.warning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 sm:text-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Gemini API Key Notice</p>
            <p className="mt-0.5">{aiHealth.gemini.warning}</p>
          </div>
        </div>
      )}

      {/* Fairness Guardrail Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-900 dark:text-emerald-200">
        <span className="inline-flex items-center gap-2 font-medium">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          Fairness &amp; Governance: Protected attributes are excluded from prompts, and AI never auto-rejects candidates.
        </span>
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <UserCheck className="h-4 w-4" />
          Human recruiter makes final decision
        </span>
      </div>

      {actionFeedback && (
        <div
          role="status"
          className={cn(
            "flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs sm:text-sm",
            actionFeedback.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          )}
        >
          <span className="inline-flex items-center gap-2">
            {actionFeedback.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            {actionFeedback.text}
          </span>
          {failedCandidateIds.length > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={screeningBusy}
              onClick={() => void handleRunScreening(failedCandidateIds)}
              className="h-7 text-xs"
            >
              <RefreshCw className="h-3 w-3" />
              Retry Failed ({failedCandidateIds.length})
            </Button>
          )}
        </div>
      )}

      {jobs.length === 0 ? (
        <EmptyState
          icon={FileSearch}
          title="No Jobs Available"
          description="Create or seed a job posting first before screening candidates."
          action={
            <Link
              href="/dashboard/jobs/new"
              className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
            >
              Create Job
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Step 1 Job + Step 2 Candidate Selection */}
          <div className="space-y-6 lg:col-span-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">1. Select Job</CardTitle>
                <CardDescription>
                  Choose the role requirements to screen candidates against.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <select
                  aria-label="Select job for screening"
                  value={selectedJobId}
                  onChange={(e) => setSelectedJobId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.department})
                    </option>
                  ))}
                </select>

                {selectedJob && (
                  <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2 text-xs">
                    <p className="font-semibold text-foreground">
                      {selectedJob.experienceLevel} &middot;{" "}
                      {selectedJob.employmentType}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedJob.requiredSkills.map((skill) => (
                        <Badge key={skill} variant="indigo" className="text-[10px]">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base">
                    2. Select Candidates ({selectedCandidateIds.length})
                  </CardTitle>
                  <Link
                    href="/dashboard/candidates/new"
                    className="text-xs font-medium text-brand-indigo hover:underline"
                  >
                    + Upload New
                  </Link>
                </div>
                <CardDescription>
                  Linked applicants are pre-selected. You can also include any workspace candidate.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {candidates.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No candidates in workspace yet.
                  </p>
                ) : (
                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {candidates.map((cand) => {
                      const isLinked =
                        cand.linkedJobIds.includes(selectedJobId);
                      const checked = selectedCandidateIds.includes(cand.id);
                      return (
                        <label
                          key={cand.id}
                          className={cn(
                            "flex cursor-pointer items-start justify-between gap-2 rounded-lg border p-2.5 text-xs transition-colors",
                            checked
                              ? "border-brand-indigo bg-brand-indigo/5"
                              : "border-border bg-background hover:bg-muted/40"
                          )}
                        >
                          <div className="flex items-start gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleCandidate(cand.id)}
                              className="mt-0.5 h-4 w-4 rounded border-input accent-brand-indigo"
                            />
                            <div>
                              <p className="font-semibold text-foreground">
                                {getCandidateFullName(cand)}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {cand.currentRole} &middot;{" "}
                                {cand.totalExperience}y
                              </p>
                            </div>
                          </div>
                          {isLinked && (
                            <Badge variant="secondary" className="text-[10px]">
                              Applied
                            </Badge>
                          )}
                        </label>
                      );
                    })}
                  </div>
                )}

                <div className="flex flex-col gap-2 pt-2 border-t border-border">
                  <Button
                    type="button"
                    variant="indigo"
                    disabled={
                      screeningBusy || selectedCandidateIds.length === 0
                    }
                    onClick={() => void handleRunScreening(selectedCandidateIds)}
                  >
                    <Sparkles className="h-4 w-4" />
                    {screeningBusy
                      ? "Screening with Gemini..."
                      : `Screen Selected (${selectedCandidateIds.length})`}
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={rankingBusy || results.length === 0}
                    onClick={() => void handleRunRanking()}
                  >
                    <Scale className="h-4 w-4" />
                    {rankingBusy
                      ? "Ranking Candidates..."
                      : "Rank Screened Candidates"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Screening Results & Ranking */}
          <div className="space-y-4 lg:col-span-8">
            {comparisonSummary && (
              <Card className="border-brand-indigo/30 bg-brand-indigo/5">
                <CardHeader className="pb-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-brand-indigo" />
                    <CardTitle className="text-base">
                      Candidate Ranking Summary
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-foreground">
                    {comparisonSummary}
                  </p>
                </CardContent>
              </Card>
            )}

            {loadingResults ? (
              <div className="space-y-4">
                <Skeleton className="h-44 w-full" />
                <Skeleton className="h-44 w-full" />
              </div>
            ) : results.length === 0 ? (
              <EmptyState
                icon={FileSearch}
                title="No Screening Results for This Job Yet"
                description="Select one or more candidates on the left and click Screen Selected to generate explainable Gemini evaluations."
              />
            ) : (
              results.map((res) => {
                const cand = candidateById.get(res.candidateId);
                const effectiveScore =
                  res.recruiterOverrideScore ?? res.matchingScore;
                const editState = overrideEdits[res.id] ?? {
                  score: "",
                  notes: "",
                };

                return (
                  <Card key={res.id}>
                    <CardHeader className="border-b border-border pb-4">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {res.rankPosition !== null && (
                              <Badge variant="indigo" className="font-mono">
                                Rank #{res.rankPosition}
                              </Badge>
                            )}
                            {cand ? (
                              <Link
                                href={`/dashboard/candidates/${cand.id}`}
                                className="text-lg font-bold text-foreground hover:text-brand-indigo hover:underline"
                              >
                                {getCandidateFullName(cand)}
                              </Link>
                            ) : (
                              <span className="text-lg font-bold">
                                Candidate {res.candidateId}
                              </span>
                            )}
                            {cand && <CandidateStageBadge stage={cand.stage} />}
                            {res.reviewedByHuman && (
                              <Badge variant="success">Human Reviewed</Badge>
                            )}
                          </div>
                          {cand && (
                            <p className="text-xs text-muted-foreground">
                              {cand.currentRole} at {cand.currentCompany}{" "}
                              &middot; {cand.totalExperience} yrs exp
                            </p>
                          )}
                        </div>

                        <div className="rounded-lg border border-brand-indigo/25 bg-brand-indigo/5 px-3.5 py-2 text-right">
                          <p className="text-[11px] font-medium text-muted-foreground">
                            {res.recruiterOverrideScore !== null
                              ? "Recruiter Override Score"
                              : "AI Matching Score"}
                          </p>
                          <p className="font-mono text-2xl font-bold text-brand-indigo">
                            {effectiveScore}
                            <span className="text-xs font-normal text-muted-foreground">
                              /100
                            </span>
                          </p>
                          {res.recruiterOverrideScore !== null && (
                            <p className="text-[10px] text-muted-foreground">
                              AI score: {res.matchingScore}/100
                            </p>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-4 pt-5">
                      {res.rankingRationale && (
                        <div className="rounded-lg border border-brand-indigo/20 bg-brand-indigo/5 px-3.5 py-2.5 text-xs">
                          <strong className="text-foreground">
                            Ranking Rationale:
                          </strong>{" "}
                          <span className="text-foreground/90">
                            {res.rankingRationale}
                          </span>
                        </div>
                      )}

                      <div>
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          Evidence-Grounded Explanation
                        </p>
                        <p className="text-sm leading-relaxed text-foreground/90">
                          {res.explanation}
                        </p>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            Matched Skills ({res.matchedSkills.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {res.matchedSkills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                None listed
                              </span>
                            ) : (
                              res.matchedSkills.map((skill) => (
                                <Badge key={skill} variant="success">
                                  {skill}
                                </Badge>
                              ))
                            )}
                          </div>
                        </div>

                        <div>
                          <p className="mb-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                            Missing / Unverified Skills (
                            {res.missingSkills.length})
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {res.missingSkills.length === 0 ? (
                              <span className="text-xs text-muted-foreground">
                                None flagged
                              </span>
                            ) : (
                              res.missingSkills.map((skill) => (
                                <Badge key={skill} variant="warning">
                                  {skill}
                                </Badge>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2 text-xs">
                        <div className="rounded-lg border border-border bg-muted/20 p-3">
                          <p className="font-semibold text-foreground mb-1">
                            Strengths
                          </p>
                          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                            {res.strengths.map((s, idx) => (
                              <li key={idx}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/20 p-3">
                          <p className="font-semibold text-foreground mb-1">
                            Areas to Review in Interview
                          </p>
                          <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                            {res.areasToReview.map((a, idx) => (
                              <li key={idx}>{a}</li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Human Recruiter Override + Stage Control */}
                      <div className="rounded-xl border border-border bg-muted/25 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-foreground">
                            Human Recruiter Review &amp; Pipeline Decision
                          </p>
                          {cand && (
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">
                                Pipeline Stage:
                              </span>
                              <select
                                aria-label={`Update pipeline stage for ${getCandidateFullName(cand)}`}
                                value={cand.stage}
                                onChange={(e) =>
                                  void handleStageChange(
                                    cand,
                                    e.target.value as CandidateStage
                                  )
                                }
                                className="h-8 rounded border border-input bg-card px-2 text-xs font-medium text-foreground"
                              >
                                {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>

                        <div className="grid gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-3">
                            <Input
                              type="number"
                              min={0}
                              max={100}
                              placeholder="Override (0–100)"
                              aria-label="Recruiter override score"
                              value={editState.score}
                              onChange={(e) =>
                                setOverrideEdits((prev) => ({
                                  ...prev,
                                  [res.id]: {
                                    ...editState,
                                    score: e.target.value,
                                  },
                                }))
                              }
                              className="h-9 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-7">
                            <Input
                              placeholder="Add recruiter review notes..."
                              aria-label="Recruiter review notes"
                              value={editState.notes}
                              onChange={(e) =>
                                setOverrideEdits((prev) => ({
                                  ...prev,
                                  [res.id]: {
                                    ...editState,
                                    notes: e.target.value,
                                  },
                                }))
                              }
                              className="h-9 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => void handleSaveOverride(res.id)}
                              className="h-9 w-full text-xs"
                            >
                              Save Review
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
