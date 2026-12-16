import Link from "next/link";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { Badge } from "@/components/ui/badge";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { formatShortDate } from "@/lib/validators/job";
import type { Candidate } from "@/types/recruitment";

export function CandidatePreviewRow({ candidate }: { candidate: Candidate }) {
  const fullName = getCandidateFullName(candidate);

  return (
    <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/dashboard/candidates/${candidate.id}`}
            className="text-sm font-semibold text-foreground hover:text-brand-indigo hover:underline"
          >
            {fullName}
          </Link>
          <CandidateStageBadge stage={candidate.stage} />
        </div>
        <p className="text-xs text-muted-foreground">
          {candidate.currentRole} &middot; {candidate.currentCompany} &middot;{" "}
          {candidate.totalExperience} yrs exp
        </p>
        <div className="flex flex-wrap gap-1.5 pt-1">
          {candidate.skills.slice(0, 4).map((skill) => (
            <Badge key={skill} variant="secondary" className="text-[11px]">
              {skill}
            </Badge>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
        <span className="text-xs font-medium text-muted-foreground">
          {candidate.location}
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">
          Applied {formatShortDate(candidate.appliedAt)}
        </span>
      </div>
    </div>
  );
}
