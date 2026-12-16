"use client";

import Link from "next/link";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { Badge } from "@/components/ui/badge";
import { CANDIDATE_STAGE_OPTIONS } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import type { Candidate, CandidateStage, Job } from "@/types/recruitment";

interface CandidatesPipelineBoardProps {
  candidates: Candidate[];
  jobsById: Map<string, Job>;
  onStageChange: (candidate: Candidate, nextStage: CandidateStage) => void;
}

export function CandidatesPipelineBoard({
  candidates,
  jobsById,
  onStageChange,
}: CandidatesPipelineBoardProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
      {CANDIDATE_STAGE_OPTIONS.map((stageCol) => {
        const stageCandidates = candidates.filter(
          (c) => c.stage === stageCol.value
        );

        return (
          <div
            key={stageCol.value}
            className="flex flex-col rounded-xl border border-border bg-muted/30 p-3"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${stageCol.colorClass}`}
                />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  {stageCol.label}
                </h3>
              </div>
              <Badge variant="outline" className="font-mono text-[11px]">
                {stageCandidates.length}
              </Badge>
            </div>

            <div className="space-y-2.5">
              {stageCandidates.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-background/50 p-4 text-center text-xs text-muted-foreground">
                  No candidates
                </div>
              ) : (
                stageCandidates.map((cand) => {
                  const fullName = getCandidateFullName(cand);
                  const firstLinkedJob = cand.linkedJobIds
                    .map((id) => jobsById.get(id))
                    .find(Boolean);

                  return (
                    <div
                      key={cand.id}
                      className="rounded-lg border border-border bg-card p-3 shadow-subtle space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/dashboard/candidates/${cand.id}`}
                          className="text-sm font-semibold text-foreground hover:text-brand-indigo hover:underline"
                        >
                          {fullName}
                        </Link>
                        <CandidateStageBadge stage={cand.stage} />
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {cand.currentRole} &middot; {cand.totalExperience} yrs
                      </p>

                      {firstLinkedJob && (
                        <p className="truncate text-[11px] font-medium text-brand-indigo">
                          {firstLinkedJob.title}
                          {cand.linkedJobIds.length > 1
                            ? ` (+${cand.linkedJobIds.length - 1})`
                            : ""}
                        </p>
                      )}

                      <div className="pt-1">
                        <select
                          aria-label={`Move ${fullName} to stage`}
                          value={cand.stage}
                          onChange={(e) =>
                            onStageChange(
                              cand,
                              e.target.value as CandidateStage
                            )
                          }
                          className="h-7 w-full rounded border border-input bg-background px-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          {CANDIDATE_STAGE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              Stage: {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

