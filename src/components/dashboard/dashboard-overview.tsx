"use client";

import * as React from "react";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { ApplicationTrendChart } from "@/components/dashboard/application-trend-chart";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { DatabaseConnectionBanner } from "@/components/dashboard/database-connection-banner";
import { PipelinePreview } from "@/components/dashboard/pipeline-preview";
import { RecentJobs } from "@/components/dashboard/recent-jobs";
import { SampleDataBanner } from "@/components/dashboard/sample-data-banner";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { useDashboardSearch } from "@/components/layout/dashboard-search-context";
import { CANDIDATE_STAGE_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { formatShortDate } from "@/lib/validators/job";
import {
  ApiClientError,
  CANDIDATES_UPDATED_EVENT,
  candidatesApi,
  JOBS_UPDATED_EVENT,
  jobsApi,
} from "@/services/api-client";
import type {
  Candidate,
  CandidateStage,
  DashboardPreviewPayload,
  DashboardStatItem,
  DateRangeKey,
  Job,
  JobStatus,
  PipelineStageItem,
  SampleActivityItem,
} from "@/types/recruitment";

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function DashboardOverview({
  initialData,
}: {
  initialData: DashboardPreviewPayload;
}) {
  const [selectedRange, setSelectedRange] = React.useState<DateRangeKey>("30d");
  const [selectedStage, setSelectedStage] =
    React.useState<CandidateStage | null>("shortlisted");
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [candidates, setCandidates] = React.useState<Candidate[]>([]);
  const [dbConnected, setDbConnected] = React.useState(false);
  const [dbError, setDbError] = React.useState<{
    message: string;
    code?: string;
    setupSteps?: string[];
  } | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<JobStatus | "all">(
    "all"
  );
  const [isLoading, setIsLoading] = React.useState(true);
  const [lastActionNotice, setLastActionNotice] = React.useState<string | null>(
    null
  );

  const { searchQuery, setSearchQuery } = useDashboardSearch();

  const loadFromDatabase = React.useCallback(async () => {
    setIsLoading(true);
    setDbError(null);
    try {
      const [dbJobs, dbCandidates] = await Promise.all([
        jobsApi.listJobs(),
        candidatesApi.listCandidates(),
      ]);
      setJobs(dbJobs);
      setCandidates(dbCandidates);
      setDbConnected(true);
    } catch (err) {
      setDbConnected(false);
      setJobs(initialData.recentJobs);
      setCandidates(initialData.recentCandidates);
      if (err instanceof ApiClientError) {
        setDbError({
          message: err.message,
          code: err.code,
          setupSteps: err.setupSteps,
        });
      } else {
        setDbError({
          message: "Unable to load live Supabase database records.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  }, [initialData.recentCandidates, initialData.recentJobs]);

  React.useEffect(() => {
    void loadFromDatabase();

    const handleSync = () => {
      void loadFromDatabase();
    };
    window.addEventListener(JOBS_UPDATED_EVENT, handleSync);
    window.addEventListener(CANDIDATES_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener(JOBS_UPDATED_EVENT, handleSync);
      window.removeEventListener(CANDIDATES_UPDATED_EVENT, handleSync);
    };
  }, [loadFromDatabase]);

  const rangeData =
    initialData.dateRanges[selectedRange] ?? initialData.dateRanges["30d"];

  const syncedStats: DashboardStatItem[] = React.useMemo(() => {
    const totalJobsCount = jobs.length;
    const activeJobsCount = jobs.filter((j) => j.status === "active").length;
    const totalCandidatesCount = candidates.length;
    const shortlistedCount = candidates.filter(
      (c) => c.stage === "shortlisted"
    ).length;
    const interviewCount = candidates.filter(
      (c) => c.stage === "interview"
    ).length;
    const hiredCount = candidates.filter((c) => c.stage === "hired").length;

    const sourceTag = dbConnected ? "Supabase DB" : "Sample preview";

    const computeChange = (curr: number, prev: number) => {
      const diff = curr - prev;
      const pct =
        prev > 0
          ? `${diff >= 0 ? "+" : ""}${((diff / prev) * 100).toFixed(1)}%`
          : "0.0%";
      const trendDirection: DashboardStatItem["trendDirection"] =
        diff > 0 ? "up" : diff < 0 ? "down" : "neutral";
      return { pct, trendDirection };
    };

    return rangeData.stats.map((stat) => {
      if (stat.id === "total-jobs") {
        const { pct, trendDirection } = computeChange(
          totalJobsCount,
          stat.previousValue
        );
        return {
          ...stat,
          value: totalJobsCount,
          changeLabel: pct,
          trendDirection,
          description: `Source: ${sourceTag}`,
        };
      }
      if (stat.id === "active-jobs") {
        const { pct, trendDirection } = computeChange(
          activeJobsCount,
          stat.previousValue
        );
        return {
          ...stat,
          value: activeJobsCount,
          changeLabel: pct,
          trendDirection,
          description: `Open roles · ${sourceTag}`,
        };
      }
      if (stat.id === "total-candidates") {
        return {
          ...stat,
          value: totalCandidatesCount,
          description: `Source: ${sourceTag}`,
        };
      }
      if (stat.id === "shortlisted-candidates") {
        return {
          ...stat,
          value: shortlistedCount,
          description: `Shortlisted · ${sourceTag}`,
        };
      }
      if (stat.id === "interviews-scheduled") {
        return {
          ...stat,
          value: interviewCount,
          description: `Interview stage · ${sourceTag}`,
        };
      }
      if (stat.id === "hires-completed") {
        return {
          ...stat,
          value: hiredCount,
          description: `Hired stage · ${sourceTag}`,
        };
      }
      return stat;
    });
  }, [jobs, candidates, dbConnected, rangeData.stats]);

  const syncedPipeline: PipelineStageItem[] = React.useMemo(() => {
    const total = Math.max(candidates.length, 1);
    return CANDIDATE_STAGE_OPTIONS.map((stageOpt) => {
      const count = candidates.filter((c) => c.stage === stageOpt.value).length;
      const pct = Number(((count / total) * 100).toFixed(1));
      return {
        stage: stageOpt.value,
        label: stageOpt.label,
        count,
        percentage: pct,
        conversionHint: `${count} of ${candidates.length} candidates (${pct}%)`,
        colorClass: stageOpt.colorClass,
        barColorHex: stageOpt.barColorHex,
      };
    });
  }, [candidates]);

  const syncedActivities: SampleActivityItem[] = React.useMemo(() => {
    const sortedCandidates = [...candidates].sort(
      (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
    );
    const candidateEvents: SampleActivityItem[] = sortedCandidates
      .slice(0, 3)
      .map((cand) => ({
        id: `cand-act-${cand.id}`,
        title: `Candidate in ${cand.stage} stage`,
        description: `${getCandidateFullName(cand)} (${cand.currentRole})`,
        relatedEntity: cand.currentCompany,
        timestampLabel: formatShortDate(cand.updatedAt),
        category:
          cand.stage === "hired"
            ? "candidate_hired"
            : cand.stage === "interview"
            ? "interview_scheduled"
            : cand.stage === "shortlisted"
            ? "candidate_shortlisted"
            : cand.stage === "screening"
            ? "screening_completed"
            : "candidate_applied",
      }));

    return [...candidateEvents, ...initialData.recentActivity.slice(0, 3)];
  }, [candidates, initialData.recentActivity]);

  const handleRangeChange = (nextRange: DateRangeKey) => {
    setSelectedRange(nextRange);
    setLastActionNotice(
      `Showing ${initialData.dateRanges[nextRange].rangeLabel} view.`
    );
  };

  const handleRefresh = () => {
    setStatusFilter("all");
    setSearchQuery("");
    setSelectedStage("shortlisted");
    setLastActionNotice(null);
    void loadFromDatabase();
  };

  const handleResetFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const handleExportCsv = () => {
    const lines: string[] = [
      `HireFlow AI Report (${rangeData.rangeLabel})`,
      `Data Source,${dbConnected ? "Supabase PostgreSQL (Development Workspace)" : "Static Fallback Preview (Supabase Disconnected)"}`,
      "",
      "KPI Metric,Value,Previous Period,Change,Description",
      ...syncedStats.map((s) =>
        [
          escapeCsvCell(s.label),
          s.value,
          s.previousValue,
          escapeCsvCell(s.changeLabel),
          escapeCsvCell(s.description),
        ].join(",")
      ),
      "",
      "Pipeline Stage,Candidate Count,Share (%)",
      ...syncedPipeline.map((p) =>
        [escapeCsvCell(p.label), p.count, `${p.percentage}%`].join(",")
      ),
      "",
      "Job Title,Department,Location,Employment Type,Workplace,Applications,Status,Posted Date",
      ...jobs.map((j) =>
        [
          escapeCsvCell(j.title),
          escapeCsvCell(j.department),
          escapeCsvCell(j.location),
          escapeCsvCell(j.employmentType),
          escapeCsvCell(j.workplaceType),
          j.applicationsCount,
          escapeCsvCell(j.status),
          escapeCsvCell(formatShortDate(j.createdAt)),
        ].join(",")
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `hireflow-report-${selectedRange}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setLastActionNotice(
      `Exported report (hireflow-report-${selectedRange}.csv).`
    );
  };

  const bannerMessage = dbConnected
    ? "Supabase PostgreSQL Connected (Dev Mode): KPI counts, jobs, candidates, and pipeline stages reflect your database workspace. Trend line series uses sample baseline data."
    : "Supabase Disconnected — Showing static sample preview data only. Configure Supabase credentials to read and persist live records.";

  return (
    <div className="space-y-6">
      <SampleDataBanner message={bannerMessage} />

      {dbError && (
        <DatabaseConnectionBanner
          message={dbError.message}
          code={dbError.code}
          setupSteps={dbError.setupSteps}
          onRetry={() => void loadFromDatabase()}
          retrying={isLoading}
        />
      )}

      <DashboardHeader
        selectedRange={selectedRange}
        onRangeChange={handleRangeChange}
        onRefresh={handleRefresh}
        onExportCsv={handleExportCsv}
        isRefreshing={isLoading}
        lastActionNotice={lastActionNotice}
      />

      <StatsCards stats={syncedStats} loading={isLoading} />

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ApplicationTrendChart
            data={rangeData.applicationTrend}
            rangeLabel={rangeData.rangeLabel}
          />
        </div>
        <div className="xl:col-span-5">
          <PipelinePreview
            stages={syncedPipeline}
            candidates={candidates}
            selectedStage={selectedStage}
            onSelectStage={setSelectedStage}
          />
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-8">
          <RecentJobs
            jobs={jobs}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onResetFilters={handleResetFilters}
          />
        </div>
        <div className="xl:col-span-4">
          <ActivityFeed activities={syncedActivities} />
        </div>
      </div>
    </div>
  );
}
