import {
  DATE_RANGE_OPTIONS,
  DEVELOPMENT_SAMPLE_DASHBOARD,
} from "@/lib/sample-data";
import type {
  DashboardPreviewPayload,
  DateRangeDashboardData,
  DateRangeKey,
} from "@/types/recruitment";

/**
 * Central Phase 2 preview service.
 * Returns clearly marked static development sample data.
 * No live database queries are executed in this phase.
 */
export function getDashboardPreviewData(): DashboardPreviewPayload {
  return DEVELOPMENT_SAMPLE_DASHBOARD;
}

export function getDashboardDataByRange(
  range: DateRangeKey = "30d"
): DateRangeDashboardData {
  return (
    DEVELOPMENT_SAMPLE_DASHBOARD.dateRanges[range] ??
    DEVELOPMENT_SAMPLE_DASHBOARD.dateRanges["30d"]
  );
}

export function getDateRangeOptions() {
  return DATE_RANGE_OPTIONS;
}
