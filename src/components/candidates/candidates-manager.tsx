"use client";

import * as React from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Kanban,
  List,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { CandidatesPipelineBoard } from "@/components/candidates/candidates-pipeline-board";
import { DeleteCandidateDialog } from "@/components/candidates/delete-candidate-dialog";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { CANDIDATE_STAGE_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { formatShortDate } from "@/lib/validators/job";
import {
  ApiClientError,
  candidatesApi,
  dbAdminApi,
  jobsApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { Candidate, CandidateStage, Job } from "@/types/recruitment";

type ExperienceFilter = "all" | "junior" | "mid" | "senior";
type SortKey = "newest" | "oldest" | "experience_high" | "name";
type ViewMode = "list" | "pipeline";

const PAGE_SIZE = 6;

export function CandidatesManager() {
  const [candidates, setCandidates] = React.useState<Candidate[]>([]);
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [viewMode, setViewMode] = React.useState<ViewMode>("list");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [stageFilter, setStageFilter] = React.useState<CandidateStage | "all">(
    "all"
  );
  const [jobFilter, setJobFilter] = React.useState<string>("all");
  const [experienceFilter, setExperienceFilter] =
    React.useState<ExperienceFilter>("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("newest");
  const [page, setPage] = React.useState(1);

  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [candidateToDelete, setCandidateToDelete] =
    React.useState<Candidate | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const [candRows, jobRows] = await Promise.all([
        candidatesApi.listCandidates(),
        jobsApi.listJobs(),
      ]);
      setCandidates(candRows);
      setJobs(jobRows);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load candidates from Supabase." });
      }
      setCandidates([]);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const jobsById = React.useMemo(() => {
    const map = new Map<string, Job>();
    for (const job of jobs) {
      map.set(job.id, job);
    }
    return map;
  }, [jobs]);

  const filteredAndSorted = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = candidates.filter((cand) => {
      if (stageFilter !== "all" && cand.stage !== stageFilter) return false;
      if (jobFilter !== "all" && !cand.linkedJobIds.includes(jobFilter)) {
        return false;
      }
      if (experienceFilter === "junior" && cand.totalExperience > 2) {
        return false;
      }
      if (
        experienceFilter === "mid" &&
        (cand.totalExperience < 3 || cand.totalExperience > 5)
      ) {
        return false;
      }
      if (experienceFilter === "senior" && cand.totalExperience < 6) {
        return false;
      }

      if (!q) return true;
      const fullName = getCandidateFullName(cand).toLowerCase();
      return (
        fullName.includes(q) ||
        cand.email.toLowerCase().includes(q) ||
        cand.currentCompany.toLowerCase().includes(q) ||
        cand.currentRole.toLowerCase().includes(q) ||
        cand.skills.some((s) => s.toLowerCase().includes(q))
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return Date.parse(a.appliedAt) - Date.parse(b.appliedAt);
        case "experience_high":
          return b.totalExperience - a.totalExperience;
        case "name":
          return getCandidateFullName(a).localeCompare(getCandidateFullName(b));
        case "newest":
        default:
          return Date.parse(b.appliedAt) - Date.parse(a.appliedAt);
      }
    });

    return sorted;
  }, [
    candidates,
    searchQuery,
    stageFilter,
    jobFilter,
    experienceFilter,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );
  const currentPage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, stageFilter, jobFilter, experienceFilter, sortBy]);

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
      setFeedback(
        `Moved ${getCandidateFullName(updated)} to "${nextStage}" stage.`
      );
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Failed to update stage."
      );
    }
  };

  const handleConfirmDelete = async (candidate: Candidate) => {
    try {
      await candidatesApi.deleteCandidate(candidate.id);
      setCandidateToDelete(null);
      setCandidates((prev) => prev.filter((c) => c.id !== candidate.id));
      setFeedback(
        `Deleted candidate "${getCandidateFullName(candidate)}" from Supabase.`
      );
    } catch (err) {
      setCandidateToDelete(null);
      setFeedback(
        err instanceof Error ? err.message : "Failed to delete candidate."
      );
    }
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStageFilter("all");
    setJobFilter("all");
    setExperienceFilter("all");
    setSortBy("newest");
  };

  const handleSeedSampleCandidates = async () => {
    setFeedback(null);
    try {
      const res = await dbAdminApi.seedSampleData();
      await loadData();
      handleResetFilters();
      setFeedback(
        `Seeded ${res.insertedCandidates} candidates (${res.skippedCandidates} skipped) and ${res.insertedJobs} jobs in Supabase.`
      );
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      }
    }
  };

  const selectClass =
    "h-9 rounded-md border border-input bg-background px-3 text-xs font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Candidate Management
            </h1>
            <Badge variant="indigo">{candidates.length} Total</Badge>
            <Badge variant="outline">Supabase PostgreSQL</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage candidate profiles, job associations, and 7-stage recruitment pipelines.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Candidate view mode"
            className="inline-flex rounded-lg border border-border bg-card p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="h-3.5 w-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("pipeline")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                viewMode === "pipeline"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Pipeline
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSeedSampleCandidates()}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Seed Sample Data
          </Button>

          <Link
            href="/dashboard/candidates/new"
            className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
          >
            <Plus className="h-4 w-4" />
            Add Candidate
          </Link>
        </div>
      </div>

      {dbError && (
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadData()}
          retrying={loading}
        />
      )}

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-brand-indigo/25 bg-brand-indigo/5 px-4 py-2.5 text-xs font-medium text-foreground sm:text-sm"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      <Card>
        <CardHeader className="space-y-4 pb-4">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, skill, company..."
                aria-label="Search candidates"
                className="h-9 pl-9 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-8">
              <select
                aria-label="Filter by stage"
                value={stageFilter}
                onChange={(e) =>
                  setStageFilter(e.target.value as CandidateStage | "all")
                }
                className={selectClass}
              >
                <option value="all">All Stages</option>
                {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by job"
                value={jobFilter}
                onChange={(e) => setJobFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All Jobs</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by experience level"
                value={experienceFilter}
                onChange={(e) =>
                  setExperienceFilter(e.target.value as ExperienceFilter)
                }
                className={selectClass}
              >
                <option value="all">All Experience</option>
                <option value="junior">0–2 years</option>
                <option value="mid">3–5 years</option>
                <option value="senior">6+ years</option>
              </select>

              <select
                aria-label="Sort candidates"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className={selectClass}
              >
                <option value="newest">Sort: Newest Applied</option>
                <option value="oldest">Sort: Oldest Applied</option>
                <option value="experience_high">Sort: Most Experience</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <strong className="text-foreground">
                {filteredAndSorted.length}
              </strong>{" "}
              of{" "}
              <strong className="text-foreground">{candidates.length}</strong>{" "}
              candidates
            </span>
            {(searchQuery ||
              stageFilter !== "all" ||
              jobFilter !== "all" ||
              experienceFilter !== "all") && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="font-medium text-brand-indigo hover:underline"
              >
                Clear active filters
              </button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <EmptyState
              icon={Users}
              title={
                candidates.length === 0
                  ? "No candidates yet"
                  : "No candidates match your filters"
              }
              description={
                candidates.length === 0
                  ? "Add a candidate or seed synthetic sample candidates into Supabase."
                  : "Try adjusting your search query, stage, job, or experience filter."
              }
              action={
                candidates.length === 0 ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      href="/dashboard/candidates/new"
                      className={cn(
                        buttonVariants({ variant: "indigo", size: "sm" })
                      )}
                    >
                      <Plus className="h-4 w-4" />
                      Add Candidate
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSeedSampleCandidates()}
                    >
                      Seed Sample Candidates
                    </Button>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleResetFilters}
                  >
                    Reset Filters
                  </Button>
                )
              }
            />
          ) : viewMode === "pipeline" ? (
            <CandidatesPipelineBoard
              candidates={filteredAndSorted}
              jobsById={jobsById}
              onStageChange={handleStageChange}
            />
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-lg border border-border lg:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Current Role</th>
                      <th className="px-4 py-3">Location &amp; Exp</th>
                      <th className="px-4 py-3">Skills</th>
                      <th className="px-4 py-3">Associated Jobs</th>
                      <th className="px-4 py-3">Stage</th>
                      <th className="px-4 py-3">Applied</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {paginated.map((cand) => {
                      const fullName = getCandidateFullName(cand);
                      const linkedJobs = cand.linkedJobIds
                        .map((id) => jobsById.get(id))
                        .filter((j): j is Job => Boolean(j));

                      return (
                        <tr
                          key={cand.id}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 py-3.5">
                            <Link
                              href={`/dashboard/candidates/${cand.id}`}
                              className="font-semibold text-foreground hover:text-brand-indigo hover:underline"
                            >
                              {fullName}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {cand.email}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="font-medium text-foreground">
                              {cand.currentRole}
                            </p>
                            <p className="text-muted-foreground">
                              {cand.currentCompany}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="text-foreground">{cand.location}</p>
                            <p className="font-mono text-muted-foreground">
                              {cand.totalExperience}{" "}
                              {cand.totalExperience === 1 ? "yr" : "yrs"}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex max-w-[190px] flex-wrap gap-1">
                              {cand.skills.slice(0, 3).map((skill) => (
                                <Badge
                                  key={skill}
                                  variant="secondary"
                                  className="text-[10px]"
                                >
                                  {skill}
                                </Badge>
                              ))}
                              {cand.skills.length > 3 && (
                                <Badge variant="outline" className="text-[10px]">
                                  +{cand.skills.length - 3}
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            {linkedJobs.length === 0 ? (
                              <span className="text-muted-foreground">
                                Unassigned
                              </span>
                            ) : (
                              <div className="space-y-0.5">
                                {linkedJobs.slice(0, 2).map((job) => (
                                  <Link
                                    key={job.id}
                                    href={`/dashboard/jobs/${job.id}`}
                                    className="block max-w-[180px] truncate font-medium text-brand-indigo hover:underline"
                                  >
                                    {job.title}
                                  </Link>
                                ))}
                                {linkedJobs.length > 2 && (
                                  <span className="text-[11px] text-muted-foreground">
                                    +{linkedJobs.length - 2} more
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <CandidateStageBadge stage={cand.stage} />
                              <select
                                aria-label={`Change stage for ${fullName}`}
                                value={cand.stage}
                                onChange={(e) =>
                                  handleStageChange(
                                    cand,
                                    e.target.value as CandidateStage
                                  )
                                }
                                className="h-7 rounded border border-input bg-background px-1.5 text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                              >
                                {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                            {formatShortDate(cand.appliedAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/dashboard/candidates/${cand.id}`}
                                aria-label={`View profile for ${fullName}`}
                                className={cn(
                                  buttonVariants({
                                    variant: "ghost",
                                    size: "icon",
                                  }),
                                  "h-8 w-8"
                                )}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Link>
                              <Link
                                href={`/dashboard/candidates/${cand.id}/edit`}
                                aria-label={`Edit ${fullName}`}
                                className={cn(
                                  buttonVariants({
                                    variant: "ghost",
                                    size: "icon",
                                  }),
                                  "h-8 w-8"
                                )}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Link>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label={`Delete ${fullName}`}
                                onClick={() => setCandidateToDelete(cand)}
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Tablet / Mobile Cards */}
              <div className="grid gap-4 md:grid-cols-2 lg:hidden">
                {paginated.map((cand) => {
                  const fullName = getCandidateFullName(cand);
                  const linkedJobs = cand.linkedJobIds
                    .map((id) => jobsById.get(id))
                    .filter((j): j is Job => Boolean(j));

                  return (
                    <div
                      key={cand.id}
                      className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 space-y-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <Link
                              href={`/dashboard/candidates/${cand.id}`}
                              className="text-sm font-semibold text-foreground hover:text-brand-indigo hover:underline"
                            >
                              {fullName}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {cand.email}
                            </p>
                          </div>
                          <CandidateStageBadge stage={cand.stage} />
                        </div>

                        <p className="text-xs text-foreground">
                          {cand.currentRole} &middot; {cand.currentCompany}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {cand.location}
                          </span>
                          <span className="font-mono text-foreground">
                            {cand.totalExperience} yrs exp
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-1 pt-1">
                          {cand.skills.slice(0, 3).map((skill) => (
                            <Badge
                              key={skill}
                              variant="secondary"
                              className="text-[10px]"
                            >
                              {skill}
                            </Badge>
                          ))}
                        </div>

                        {linkedJobs.length > 0 && (
                          <p className="text-xs text-brand-indigo">
                            Job: {linkedJobs.map((j) => j.title).join(", ")}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2.5 border-t border-border pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            Applied {formatShortDate(cand.appliedAt)}
                          </span>
                          <select
                            aria-label={`Change stage for ${fullName}`}
                            value={cand.stage}
                            onChange={(e) =>
                              handleStageChange(
                                cand,
                                e.target.value as CandidateStage
                              )
                            }
                            className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground"
                          >
                            {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/candidates/${cand.id}`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "sm" }),
                              "flex-1 h-8 text-xs"
                            )}
                          >
                            View Profile
                          </Link>
                          <Link
                            href={`/dashboard/candidates/${cand.id}/edit`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "sm" }),
                              "flex-1 h-8 text-xs"
                            )}
                          >
                            Edit
                          </Link>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-label={`Delete ${fullName}`}
                            onClick={() => setCandidateToDelete(cand)}
                            className="h-8 px-2.5 text-destructive hover:bg-destructive/10"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground">
                  <span>
                    Page{" "}
                    <strong className="text-foreground">{currentPage}</strong>{" "}
                    of <strong className="text-foreground">{totalPages}</strong>
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                    >
                      Next
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <DeleteCandidateDialog
        candidate={candidateToDelete}
        onCancel={() => setCandidateToDelete(null)}
        onConfirm={(c) => void handleConfirmDelete(c)}
      />
    </div>
  );
}

