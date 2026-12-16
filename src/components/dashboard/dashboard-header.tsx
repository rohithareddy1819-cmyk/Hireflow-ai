"use client";

import * as React from "react";
import { Calendar, Download, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DATE_RANGE_OPTIONS } from "@/lib/sample-data";
import { cn } from "@/lib/utils";
import type { DateRangeKey } from "@/types/recruitment";

interface DashboardHeaderProps {
  selectedRange: DateRangeKey;
  onRangeChange: (range: DateRangeKey) => void;
  onRefresh: () => void;
  onExportCsv: () => void;
  isRefreshing: boolean;
  lastActionNotice: string | null;
}

export function DashboardHeader({
  selectedRange,
  onRangeChange,
  onRefresh,
  onExportCsv,
  isRefreshing,
  lastActionNotice,
}: DashboardHeaderProps) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Recruitment Overview
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track your hiring performance and recruitment activities.
        </p>
        {lastActionNotice && (
          <p
            role="status"
            className="mt-1.5 text-xs font-medium text-brand-indigo"
          >
            {lastActionNotice}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* Date-range selector */}
        <div className="relative inline-flex items-center">
          <Calendar
            aria-hidden="true"
            className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted-foreground"
          />
          <select
            aria-label="Select sample date range"
            value={selectedRange}
            onChange={(e) => onRangeChange(e.target.value as DateRangeKey)}
            className="h-9 rounded-md border border-input bg-card pl-8 pr-8 text-xs font-medium text-foreground shadow-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
          >
            {DATE_RANGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isRefreshing}
          aria-label="Reset and reload sample dashboard data"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
          />
          <span>{isRefreshing ? "Refreshing..." : "Refresh"}</span>
        </Button>

        <Button
          type="button"
          variant="indigo"
          size="sm"
          onClick={onExportCsv}
          aria-label="Export sample recruitment report as CSV"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export Report</span>
        </Button>
      </div>
    </div>
  );
}

