"use client";

import * as React from "react";
import Link from "next/link";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Eye,
  MapPin,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { DeleteJobDialog } from "@/components/jobs/delete-job-dialog";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  EMPLOYMENT_TYPE_OPTIONS,
  JOB_STATUS_OPTIONS,
} from "@/lib/sample-data";
import { formatSalaryRange, formatShortDate } from "@/lib/validators/job";
import {
  ApiClientError,
  dbAdminApi,
  jobsApi,
} from "@/services/api-client";
import { cn } from "@/lib/utils";
import type { EmploymentType, Job, JobStatus } from "@/types/recruitment";

type SortKey =
  | "newest"
  | "oldest"
  | "applications"
  | "title"
  | "salary_high";

const PAGE_SIZE = 6;

export function JobsManager() {
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<JobStatus | "all">(
    "all"
  );
  const [departmentFilter, setDepartmentFilter] = React.useState<string>("all");
  const [employmentFilter, setEmploymentFilter] = React.useState<
    EmploymentType | "all"
  >("all");
  const [sortBy, setSortBy] = React.useState<SortKey>("newest");
  const [page, setPage] = React.useState(1);

  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [jobToDelete, setJobToDelete] = React.useState<Job | null>(null);
  const [feedback, setFeedback] = React.useState<string | null>(null);

  const loadJobs = React.useCallback(async () => {
    setLoading(true);
    setDbError(null);
    try {
      const rows = await jobsApi.listJobs();
      setJobs(rows);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({ message: "Failed to load jobs from Supabase." });
      }
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  const departments = React.useMemo(() => {
    const set = new Set(jobs.map((j) => j.department).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  const filteredAndSortedJobs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = jobs.filter((job) => {
      if (statusFilter !== "all" && job.status !== statusFilter) return false;
      if (departmentFilter !== "all" && job.department !== departmentFilter) {
        return false;
      }
      if (
        employmentFilter !== "all" &&
        job.employmentType !== employmentFilter
      ) {
        return false;
      }
      if (!q) return true;

      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.requiredSkills.some((s) => s.toLowerCase().includes(q))
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      switch (sortBy) {
        case "oldest":
          return Date.parse(a.createdAt) - Date.parse(b.createdAt);
        case "applications":
          return b.applicationsCount - a.applicationsCount;
        case "title":
          return a.title.localeCompare(b.title);
        case "salary_high":
          return (b.maximumSalary ?? 0) - (a.maximumSalary ?? 0);
        case "newest":
        default:
          return Date.parse(b.createdAt) - Date.parse(a.createdAt);
      }
    });

    return sorted;
  }, [
    jobs,
    searchQuery,
    statusFilter,
    departmentFilter,
    employmentFilter,
    sortBy,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSortedJobs.length / PAGE_SIZE)
  );
  const currentPage = Math.min(page, totalPages);
  const paginatedJobs = filteredAndSortedJobs.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  React.useEffect(() => {
    setPage(1);
  }, [searchQuery, statusFilter, departmentFilter, employmentFilter, sortBy]);

  const handleStatusChange = async (job: Job, nextStatus: JobStatus) => {
    if (job.status === nextStatus) return;
    try {
      const updated = await jobsApi.updateJobStatus(job.id, nextStatus);
      setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
      setFeedback(`Updated "${updated.title}" status to ${nextStatus}.`);
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : "Failed to update job status."
      );
    }
  };

  const handleConfirmDelete = async (job: Job) => {
    try {
      await jobsApi.deleteJob(job.id);
      setJobToDelete(null);
      setJobs((prev) => prev.filter((j) => j.id !== job.id));
      setFeedback(`Deleted "${job.title}" from Supabase database.`);
    } catch (err) {
      setJobToDelete(null);
      setFeedback(
        err instanceof Error ? err.message : "Failed to delete job."
      );
    }
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setDepartmentFilter("all");
    setEmploymentFilter("all");
    setSortBy("newest");
  };

  const handleSeedSampleJobs = async () => {
    setFeedback(null);
    try {
      const res = await dbAdminApi.seedSampleData();
      await loadJobs();
      handleResetFilters();
      setFeedback(
        `Seeded ${res.insertedJobs} jobs (${res.skippedJobs} skipped) and ${res.insertedCandidates} candidates in Supabase.`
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
              Job Management
            </h1>
            <Badge variant="outline">Supabase PostgreSQL</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, review, edit, filter, and manage job requisitions in your PostgreSQL workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleSeedSampleJobs()}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Seed Sample Data
          </Button>
          <Link
            href="/dashboard/jobs/new"
            className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
          >
            <Plus className="h-4 w-4" />
            Create Job
          </Link>
        </div>
      </div>

      {dbError && (
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadJobs()}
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
          {/* Search + Filters */}
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, skill, location..."
                aria-label="Search jobs"
                className="h-9 pl-9 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:col-span-8">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as JobStatus | "all")
                }
                className={selectClass}
              >
                <option value="all">All Statuses</option>
                {JOB_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className={selectClass}
              >
                <option value="all">All Departments</option>
                {departments.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by employment type"
                value={employmentFilter}
                onChange={(e) =>
                  setEmploymentFilter(
                    e.target.value as EmploymentType | "all"
                  )
                }
                className={selectClass}
              >
                <option value="all">All Types</option>
                {EMPLOYMENT_TYPE_OPTIONS.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort jobs"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortKey)}
                className={selectClass}
              >
                <option value="newest">Sort: Newest</option>
                <option value="oldest">Sort: Oldest</option>
                <option value="applications">Sort: Most Applications</option>
                <option value="title">Sort: Title (A–Z)</option>
                <option value="salary_high">Sort: Highest Salary</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              Showing{" "}
              <strong className="text-foreground">
                {filteredAndSortedJobs.length}
              </strong>{" "}
              of <strong className="text-foreground">{jobs.length}</strong>{" "}
              jobs
            </span>
            {(searchQuery ||
              statusFilter !== "all" ||
              departmentFilter !== "all" ||
              employmentFilter !== "all") && (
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
          ) : paginatedJobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title={
                jobs.length === 0
                  ? "No job postings yet"
                  : "No jobs match your filters"
              }
              description={
                jobs.length === 0
                  ? "Create your first job posting or seed synthetic sample jobs into Supabase."
                  : "Try adjusting your search query, status, department, or employment type filters."
              }
              action={
                jobs.length === 0 ? (
                  <div className="flex flex-wrap justify-center gap-2">
                    <Link
                      href="/dashboard/jobs/new"
                      className={cn(
                        buttonVariants({ variant: "indigo", size: "sm" })
                      )}
                    >
                      <Plus className="h-4 w-4" />
                      Create Job
                    </Link>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleSeedSampleJobs()}
                    >
                      Seed Sample Jobs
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
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto rounded-lg border border-border lg:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                      <th className="px-4 py-3">Job Title</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Location &amp; Workplace</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Salary</th>
                      <th className="px-4 py-3 text-right">Apps</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Posted</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {paginatedJobs.map((job) => {
                      const salary = formatSalaryRange(
                        job.minimumSalary,
                        job.maximumSalary,
                        job.salaryCurrency
                      );
                      return (
                        <tr
                          key={job.id}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 py-3.5">
                            <Link
                              href={`/dashboard/jobs/${job.id}`}
                              className="font-semibold text-foreground hover:text-brand-indigo hover:underline"
                            >
                              {job.title}
                            </Link>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {job.openings}{" "}
                              {job.openings === 1 ? "opening" : "openings"}{" "}
                              &middot; {job.experienceLevel}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            {job.department}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            <p className="text-foreground">{job.location}</p>
                            <p className="text-muted-foreground">
                              {job.workplaceType}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-muted-foreground">
                            {job.employmentType}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-foreground">
                            {salary ?? "Not listed"}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-foreground">
                            {job.applicationsCount}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <JobStatusBadge status={job.status} />
                              <select
                                aria-label={`Change status for ${job.title}`}
                                value={job.status}
                                onChange={(e) =>
                                  handleStatusChange(
                                    job,
                                    e.target.value as JobStatus
                                  )
                                }
                                className="h-7 rounded border border-input bg-background px-1.5 text-[11px] text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                              >
                                {JOB_STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-muted-foreground">
                            {formatShortDate(job.createdAt)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <Link
                                href={`/dashboard/jobs/${job.id}`}
                                aria-label={`View ${job.title}`}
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
                                href={`/dashboard/jobs/${job.id}/edit`}
                                aria-label={`Edit ${job.title}`}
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
                                aria-label={`Delete ${job.title}`}
                                onClick={() => setJobToDelete(job)}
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
                {paginatedJobs.map((job) => {
                  const salary = formatSalaryRange(
                    job.minimumSalary,
                    job.maximumSalary,
                    job.salaryCurrency
                  );
                  return (
                    <div
                      key={job.id}
                      className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 space-y-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={`/dashboard/jobs/${job.id}`}
                            className="text-sm font-semibold text-foreground hover:text-brand-indigo hover:underline"
                          >
                            {job.title}
                          </Link>
                          <JobStatusBadge status={job.status} />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {job.department} &middot; {job.employmentType} &middot;{" "}
                          {job.workplaceType}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" />
                            {job.location}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-foreground">
                            <Users className="h-3.5 w-3.5 text-brand-indigo" />
                            {job.applicationsCount} apps
                          </span>
                        </div>
                        {salary && (
                          <p className="font-mono text-xs font-medium text-foreground">
                            {salary}
                          </p>
                        )}
                      </div>

                      <div className="space-y-2.5 border-t border-border pt-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground">
                            Posted {formatShortDate(job.createdAt)}
                          </span>
                          <select
                            aria-label={`Change status for ${job.title}`}
                            value={job.status}
                            onChange={(e) =>
                              handleStatusChange(
                                job,
                                e.target.value as JobStatus
                              )
                            }
                            className="h-7 rounded border border-input bg-background px-2 text-xs text-foreground"
                          >
                            {JOB_STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex items-center gap-2">
                          <Link
                            href={`/dashboard/jobs/${job.id}`}
                            className={cn(
                              buttonVariants({ variant: "outline", size: "sm" }),
                              "flex-1 h-8 text-xs"
                            )}
                          >
                            View
                          </Link>
                          <Link
                            href={`/dashboard/jobs/${job.id}/edit`}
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
                            aria-label={`Delete ${job.title}`}
                            onClick={() => setJobToDelete(job)}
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
                    Page <strong className="text-foreground">{currentPage}</strong>{" "}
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

      <DeleteJobDialog
        job={jobToDelete}
        onCancel={() => setJobToDelete(null)}
        onConfirm={(j) => void handleConfirmDelete(j)}
      />
    </div>
  );
}

