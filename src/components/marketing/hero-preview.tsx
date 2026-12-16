"use client";

import * as React from "react";
import {
  CheckCircle2,
  FileSearch,
  ShieldCheck,
  Sparkles,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SampleCandidate {
  id: string;
  name: string;
  role: string;
  score: number;
  stage: "Shortlisted" | "Interview" | "Resume Screening";
  matchedSkills: string[];
  missingSkills: string[];
  evidence: string;
}

const PREVIEW_CANDIDATES: SampleCandidate[] = [
  {
    id: "cand-1",
    name: "Elena Rostova",
    role: "6 yrs · Full-Stack TypeScript",
    score: 94,
    stage: "Shortlisted",
    matchedSkills: ["Next.js", "TypeScript", "PostgreSQL", "Row Level Security"],
    missingSkills: ["Terraform"],
    evidence:
      "Led multi-tenant SaaS migration on PostgreSQL with strict tenant isolation and React App Router architecture.",
  },
  {
    id: "cand-2",
    name: "Marcus Chen",
    role: "5 yrs · Backend & AI Systems",
    score: 88,
    stage: "Interview",
    matchedSkills: ["TypeScript", "PostgreSQL", "REST APIs", "Gemini SDK"],
    missingSkills: ["Tailwind CSS"],
    evidence:
      "Designed structured JSON extraction pipelines and asynchronous document screening workers in production.",
  },
  {
    id: "cand-3",
    name: "Priya Nair",
    role: "4 yrs · Product Engineer",
    score: 81,
    stage: "Resume Screening",
    matchedSkills: ["React", "TypeScript", "Node.js", "SQL"],
    missingSkills: ["Supabase RLS", "Gemini API"],
    evidence:
      "Strong frontend systems ownership with accessible component libraries; requires onboarding on RLS policies.",
  },
];

export function HeroPreview() {
  const [selectedId, setSelectedId] = React.useState<string>(
    PREVIEW_CANDIDATES[0].id
  );
  const selected =
    PREVIEW_CANDIDATES.find((c) => c.id === selectedId) ?? PREVIEW_CANDIDATES[0];

  return (
    <div className="relative mx-auto mt-12 max-w-5xl">
      <div className="rounded-2xl border border-border bg-card shadow-elevated overflow-hidden">
        {/* Window Chrome */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-red-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
            <span className="ml-2 font-mono text-xs text-muted-foreground">
              app.hireflow.ai / dashboard / resume-screening
            </span>
          </div>
          <Badge variant="indigo" className="text-[11px]">
            <Sparkles className="h-3 w-3" />
            Interactive UI Preview (Sample Data)
          </Badge>
        </div>

        {/* Workspace Content */}
        <div className="grid gap-0 lg:grid-cols-12">
          {/* Left Candidate List */}
          <div className="border-b border-border p-5 lg:col-span-5 lg:border-b-0 lg:border-r">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Pipeline
                </p>
                <h3 className="text-sm font-semibold text-foreground">
                  Senior Full-Stack Engineer
                </h3>
              </div>
              <Badge variant="outline">3 Ranked</Badge>
            </div>

            <div className="space-y-2.5">
              {PREVIEW_CANDIDATES.map((candidate) => {
                const isSelected = candidate.id === selected.id;
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => setSelectedId(candidate.id)}
                    className={cn(
                      "w-full rounded-lg border p-3 text-left transition-all",
                      isSelected
                        ? "border-brand-indigo bg-brand-indigo/5 shadow-subtle"
                        : "border-border bg-background/50 hover:border-muted-foreground/30 hover:bg-muted/40"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {candidate.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {candidate.role}
                        </p>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="font-mono text-sm font-semibold text-brand-indigo">
                          {candidate.score}%
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          match
                        </span>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <Badge
                        variant={
                          candidate.stage === "Shortlisted"
                            ? "success"
                            : candidate.stage === "Interview"
                            ? "indigo"
                            : "secondary"
                        }
                        className="text-[11px]"
                      >
                        {candidate.stage}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {isSelected ? "Inspecting" : "Click to inspect"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Explainable Screening View */}
          <div className="p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <FileSearch className="h-4 w-4 text-brand-indigo" />
                  <span className="text-xs font-medium uppercase tracking-wider text-brand-indigo">
                    Explainable Screening Summary
                  </span>
                </div>
                <h4 className="mt-1 text-lg font-semibold text-foreground">
                  {selected.name}
                </h4>
                <p className="text-xs text-muted-foreground">{selected.role}</p>
              </div>

              <div className="rounded-lg border border-brand-indigo/20 bg-brand-indigo/5 px-3.5 py-2 text-right">
                <p className="text-[11px] font-medium text-muted-foreground">
                  Requirement Alignment
                </p>
                <p className="font-mono text-2xl font-bold text-brand-indigo">
                  {selected.score}
                  <span className="text-sm font-normal text-muted-foreground">
                    /100
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                  Evidence Grounded in Resume
                </p>
                <p className="rounded-lg border border-border bg-muted/30 p-3 text-sm leading-relaxed text-foreground">
                  {selected.evidence}
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Matched Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.matchedSkills.map((skill) => (
                      <Badge key={skill} variant="success">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400">
                    <AlertCircle className="h-3.5 w-3.5" />
                    Areas to Verify
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.missingSkills.map((skill) => (
                      <Badge key={skill} variant="warning">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-indigo" />
                  Protected attributes excluded · Audit logged
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  Human recruiter makes final decision
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

