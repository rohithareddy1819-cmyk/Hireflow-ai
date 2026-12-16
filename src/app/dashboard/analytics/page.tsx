import { BarChart3 } from "lucide-react";
import { DashboardPlaceholderPage } from "@/components/dashboard/placeholder-page";
import { PipelinePreview } from "@/components/dashboard/pipeline-preview";
import {
  getDashboardDataByRange,
  getDashboardPreviewData,
} from "@/services/dashboard-preview.service";

export default function AnalyticsPlaceholderPage() {
  const { pipeline } = getDashboardDataByRange("30d");
  const { recentCandidates } = getDashboardPreviewData();

  return (
    <DashboardPlaceholderPage
      title="Analytics"
      description="Measure conversion rates, screening completion, time-to-hire, and job-wise performance."
      phaseLabel="Phase 1/2 Placeholder"
      icon={BarChart3}
      plannedCapabilities={[
        "Live SQL-backed funnel & conversion rate metrics",
        "Applications over time & hiring trend charts",
        "Job-wise candidate distribution breakdown",
        "Recruitment Insights Agent bottleneck summaries",
      ]}
      previewSlot={
        <PipelinePreview stages={pipeline} candidates={recentCandidates} />
      }
    />
  );
}
