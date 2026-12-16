"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Eye,
  MapPin,
  Pencil,
  Search,
  Users,
} from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { formatShortDate } from "@/lib/validators/job";
import { cn } from "@/lib/utils";
import type { Job, JobStatus } from "@/types/recruitment";

interface RecentJobsProps {
  jobs: Job[];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: JobStatus | "all";
  onStatusFilterChange: (status: JobStatus | "all") => void;
  onResetFilters: () => void;
}

const STATUS_FILTERS: { label: string; value: JobStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Draft", value: "draft" },
  { label: "Paused", value: "paused" },
  { label: "Closed", value: "closed" },
];

export function RecentJobs({
  jobs,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onResetFilters,
}: RecentJobsProps) {
  const filteredJobs = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs
      .filter((job) => {
        const matchesStatus =
          statusFilter === "all" || job.status === statusFilter;
        const matchesQuery =
          !q ||
          job.title.toLowerCase().includes(q) ||
          job.department.toLowerCase().includes(q) ||
          job.location.toLowerCase().includes(q) ||
          job.employmentType.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      })
      .slice(0, 6);
  }, [jobs, searchQuery, statusFilter]);

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <CardTitle>Recent Jobs</CardTitle>
              <Badge variant="outline">
                Synced ({filteredJobs.length})
              </Badge>
            </div>
            <CardDescription className="mt-1">
              Recent postings from your development job repository.
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-52">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Filter jobs..."
                aria-label="Filter recent jobs"
                className="h-9 pl-8 text-xs sm:text-sm"
              />
            </div>
            <Link
              href="/dashboard/jobs"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Manage all
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter jobs by status"
        >
          {STATUS_FILTERS.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => onStatusFilterChange(filter.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                statusFilter === filter.value
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent>
        {filteredJobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No matching jobs"
            description="Adjust your search query or status filter, or create a new job posting."
            action={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onResetFilters}
              >
                Reset Filters
              </Button>
            }
          />
        ) : (
          <>
            {/* Desktop / Tablet Table */}
            <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40 text-xs font-semibold text-muted-foreground">
                    <th className="px-4 py-3">Job Title</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Applications</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Posted Date</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {filteredJobs.map((job) => (
                    <tr
                      key={job.id}
                      className="transition-colors hover:bg-muted/30"
                    >
                      <td className="px-4 py-3 font-medium text-foreground">
                        <Link
                          href={`/dashboard/jobs/${job.id}`}
                          className="hover:text-brand-indigo hover:underline"
                        >
                          {job.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {job.department}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {job.location}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {job.employmentType}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-foreground">
                        {job.applicationsCount}
                      </td>
                      <td className="px-4 py-3">
                        <JobStatusBadge status={job.status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {formatShortDate(job.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/dashboard/jobs/${job.id}`}
                            aria-label={`View job ${job.title}`}
                            className={cn(
                              buttonVariants({ variant: "ghost", size: "sm" }),
                              "h-8 px-2.5 text-xs"
                            )}
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Link>
                          <Link
                            href={`/dashboard/jobs/${job.id}/edit`}
                            aria-label={`Edit job ${job.title}`}
                            className={cn(
                              buttonVariants({ variant: "ghost", size: "sm" }),
                              "h-8 px-2.5 text-xs"
                            )}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="space-y-3 md:hidden">
              {filteredJobs.map((job) => (
                <div
                  key={job.id}
                  className="rounded-lg border border-border bg-card p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/dashboard/jobs/${job.id}`}
                        className="text-sm font-semibold text-foreground hover:text-brand-indigo hover:underline"
                      >
                        {job.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {job.department} &middot; {job.employmentType}
                      </p>
                    </div>
                    <JobStatusBadge status={job.status} />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-foreground">
                      <Users className="h-3.5 w-3.5 text-brand-indigo" />
                      {job.applicationsCount} apps
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-border pt-2.5">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      Posted {formatShortDate(job.createdAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/dashboard/jobs/${job.id}`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-7 px-2.5 text-xs"
                        )}
                      >
                        View
                      </Link>
                      <Link
                        href={`/dashboard/jobs/${job.id}/edit`}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "h-7 px-2.5 text-xs"
                        )}
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
