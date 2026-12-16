import { Calendar } from "lucide-react";
import { DashboardPlaceholderPage } from "@/components/dashboard/placeholder-page";

export default function InterviewsPlaceholderPage() {
  return (
    <DashboardPlaceholderPage
      title="Interviews"
      description="Manage interview schedules and generate role-specific candidate interview questions."
      phaseLabel="Phase 1 Placeholder"
      icon={Calendar}
      plannedCapabilities={[
        "Schedule & track technical and behavioral interviews",
        "Personalized Interview Question Generator agent",
        "Suggested evaluation criteria per question",
        "Interviewer feedback summaries and status tracking",
      ]}
    />
  );
}

