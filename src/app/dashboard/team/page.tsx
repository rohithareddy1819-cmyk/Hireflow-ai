import { UserCog } from "lucide-react";
import { DashboardPlaceholderPage } from "@/components/dashboard/placeholder-page";

export default function TeamPlaceholderPage() {
  return (
    <DashboardPlaceholderPage
      title="Team"
      description="Manage company workspace members and role-based permissions across hiring teams."
      phaseLabel="Phase 1 Placeholder"
      icon={UserCog}
      plannedCapabilities={[
        "Multi-tenant organization member directory",
        "Role-based access: Owner, Admin, Recruiter, Hiring Manager",
        "Member invitations and role updates",
        "Audit log tracking for workspace governance",
      ]}
    />
  );
}

