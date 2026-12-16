"use client";

import * as React from "react";
import Link from "next/link";
import { BarChart3, Users, X } from "lucide-react";
import { CandidateStageBadge } from "@/components/candidates/candidate-stage-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getCandidateFullName } from "@/lib/validators/candidate";
import { cn } from "@/lib/utils";
import type {
  Candidate,
  CandidateStage,
  PipelineStageItem,
} from "@/types/recruitment";

interface PipelinePreviewProps {
  stages: PipelineStageItem[];
  candidates?: Candidate[];
  selectedStage?: CandidateStage | null;
  onSelectStage?: (stage: CandidateStage | null) => void;
}

export function PipelinePreview({
  stages,
  candidates = [],
  selectedStage: controlledStage,
  onSelectStage,
}: PipelinePreviewProps) {
  const [internalStage, setInternalStage] =
    React.useState<CandidateStage | null>("shortlisted");
  const [hoveredStage, setHoveredStage] =
    React.useState<CandidateStage | null>(null);

  const activeStageKey =
    controlledStage !== undefined ? controlledStage : internalStage;

  const handleStageSelect = (stage: CandidateStage) => {
    const next = activeStageKey === stage ? null : stage;
    if (onSelectStage) {
      onSelectStage(next);
    } else {
      setInternalStage(next);
    }
  };

  const maxCount = Math.max(...stages.map((s) => s.count), 1);
  const activeStageMeta = stages.find((s) => s.stage === activeStageKey);
  const matchingCandidates = activeStageKey
    ? candidates.filter((c) => c.stage === activeStageKey)
    : [];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-brand-indigo" />
            <CardTitle>Recruitment Pipeline</CardTitle>
          </div>
          <CardDescription className="mt-1">
            Click any stage to inspect matching sample candidates.
          </CardDescription>
        </div>
        <Badge variant="outline" className="shrink-0">
          {stages.length} Stages · Synced
        </Badge>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between space-y-5">
        {/* Interactive Stage Bars */}
        <div className="space-y-2.5">
          {stages.map((stage) => {
            const widthPercent = Math.max(
              Math.round((stage.count / maxCount) * 100),
              5
            );
            const isSelected = activeStageKey === stage.stage;
            const isHovered = hoveredStage === stage.stage;

            return (
              <div key={stage.stage} className="relative">
                <button
                  type="button"
                  onClick={() => handleStageSelect(stage.stage)}
                  onMouseEnter={() => setHoveredStage(stage.stage)}
                  onMouseLeave={() => setHoveredStage(null)}
                  onFocus={() => setHoveredStage(stage.stage)}
                  onBlur={() => setHoveredStage(null)}
                  aria-pressed={isSelected}
                  className={cn(
                    "block w-full rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected
                      ? "border-brand-indigo bg-brand-indigo/5"
                      : "border-border/60 bg-background/40 hover:bg-muted/50"
                  )}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-foreground">
                      {stage.label}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      <strong className="text-foreground">{stage.count}</strong>{" "}
                      ({stage.percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        stage.colorClass
                      )}
                      style={{ width: `${widthPercent}%` }}
                    />
                  </div>
                </button>

                {isHovered && (
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-2 -top-7 z-20 rounded-md border border-border bg-popover px-2.5 py-1 text-[11px] font-medium text-popover-foreground shadow-elevated"
                  >
                    {stage.conversionHint}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Selected Stage Candidate Drilldown */}
        <div className="rounded-xl border border-border bg-muted/30 p-3.5">
          {activeStageMeta ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <Users className="h-3.5 w-3.5 text-brand-indigo" />
                  <span className="font-semibold text-foreground">
                    {activeStageMeta.label} Stage
                  </span>
                  <span className="text-muted-foreground">
                    &middot; {activeStageMeta.count} total in range
                  </span>
                </div>
                {onSelectStage && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onSelectStage(null)}
                    className="h-6 px-2 text-xs text-muted-foreground"
                  >
                    <X className="h-3 w-3" />
                    Clear
                  </Button>
                )}
              </div>

              {matchingCandidates.length > 0 ? (
                <ul className="space-y-2">
                  {matchingCandidates.map((cand) => (
                    <li
                      key={cand.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/dashboard/candidates/${cand.id}`}
                          className="block truncate font-semibold text-foreground hover:text-brand-indigo hover:underline"
                        >
                          {getCandidateFullName(cand)}
                        </Link>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {cand.currentRole} &middot; {cand.currentCompany}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <CandidateStageBadge stage={cand.stage} />
                        <span className="font-mono text-xs text-muted-foreground">
                          {cand.totalExperience}y
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No candidates currently in the {activeStageMeta.label} stage.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">
              Select any pipeline stage above to inspect sample candidates and stage conversion details.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
