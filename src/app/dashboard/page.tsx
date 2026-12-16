import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { getDashboardPreviewData } from "@/services/dashboard-preview.service";

export default function DashboardOverviewPage() {
  const data = getDashboardPreviewData();

  return <DashboardOverview initialData={data} />;
}
