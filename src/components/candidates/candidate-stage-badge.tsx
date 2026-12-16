import { Badge } from "@/components/ui/badge";
import type { CandidateStage } from "@/types/recruitment";

const STAGE_META: Record<
  CandidateStage,
  {
    label: string;
    variant:
      | "secondary"
      | "indigo"
      | "violet"
      | "warning"
      | "default"
      | "success"
      | "destructive";
  }
> = {
  applied: { label: "Applied", variant: "secondary" },
  screening: { label: "Screening", variant: "indigo" },
  shortlisted: { label: "Shortlisted", variant: "violet" },
  interview: { label: "Interview", variant: "warning" },
  offered: { label: "Offered", variant: "default" },
  hired: { label: "Hired", variant: "success" },
  rejected: { label: "Rejected", variant: "destructive" },
};

export function CandidateStageBadge({ stage }: { stage: CandidateStage }) {
  const meta = STAGE_META[stage];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
