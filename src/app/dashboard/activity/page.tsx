import { Activity } from "lucide-react";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { DashboardPlaceholderPage } from "@/components/dashboard/placeholder-page";
import { getDashboardPreviewData } from "@/services/dashboard-preview.service";

export default function ActivityPlaceholderPage() {
  const { recentActivity } = getDashboardPreviewData();

  return (
    <DashboardPlaceholderPage
      title="Recruitment Activity"
      description="Audit-ready stream of job updates, screening completions, interviews, and hiring milestones."
      phaseLabel="Activity Placeholder"
      icon={Activity}
      plannedCapabilities={[
        "Live tenant-scoped event stream from audit_logs",
        "Filter by event category, recruiter, or job",
        "Exportable compliance & hiring history",
        "Real-time notifications integration",
      ]}
      previewSlot={<ActivityFeed activities={recentActivity} />}
    />
  );
}

