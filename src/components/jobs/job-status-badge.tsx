import { Badge } from "@/components/ui/badge";
import type { JobStatus } from "@/types/recruitment";

const STATUS_META: Record<
  JobStatus,
  { label: string; variant: "success" | "secondary" | "warning" | "outline" }
> = {
  active: { label: "Active", variant: "success" },
  draft: { label: "Draft", variant: "secondary" },
  paused: { label: "Paused", variant: "warning" },
  closed: { label: "Closed", variant: "outline" },
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const meta = STATUS_META[status];
  return <Badge variant={meta.variant}>{meta.label}</Badge>;
}
