"use client";

import * as React from "react";
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  RefreshCw,
  Scale,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatShortDate } from "@/lib/validators/job";
import {
  aiApi,
  type AiHealthResponse,
  ApiClientError,
} from "@/services/api-client";
import type { AiAgentRunRecord, ParsedJobDescription } from "@/types/recruitment";

const AGENT_CATALOG = [
  {
    name: "JD Parser Agent",
    status: "Active (Phase 7)",
    description:
      "Extracts job title, required/preferred skills, experience, responsibilities, and qualifications from raw JD text.",
    icon: FileText,
  },
  {
    name: "Resume Parser Agent",
    status: "Active (Phase 6/7)",
    description:
      "Extracts candidate skills, work history, education, and certifications from uploaded PDFs with schema validation.",
    icon: UploadCloud,
  },
  {
    name: "Resume Screening Agent",
    status: "Active (Phase 7)",
    description:
      "Computes explainable 0–100 job alignment scores grounded in resume evidence while excluding protected characteristics.",
    icon: Sparkles,
  },
  {
    name: "Candidate Ranking Agent",
    status: "Active (Phase 7)",
    description:
      "Compares screened candidates for a role transparently and allows human recruiters to review and override ranks.",
    icon: Scale,
  },
];

export function AiAgentsConsole() {
  const [health, setHealth] = React.useState<AiHealthResponse | null>(null);
  const [runs, setRuns] = React.useState<AiAgentRunRecord[]>([]);
  const [loading, setLoading] = React.useState(true);

  const [rawJd, setRawJd] = React.useState("");
  const [parsingJd, setParsingJd] = React.useState(false);
  const [parsedJd, setParsedJd] = React.useState<ParsedJobDescription | null>(
    null
  );
  const [jdError, setJdError] = React.useState<string | null>(null);

  const loadConsole = React.useCallback(async () => {
    setLoading(true);
    try {
      const [h, r] = await Promise.all([
        aiApi.getHealth(),
        aiApi.listAgentRuns().catch(() => []),
      ]);
      setHealth(h);
      setRuns(r);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadConsole();
  }, [loadConsole]);

  const handleParseJd = async () => {
    setJdError(null);
    setParsedJd(null);
    setParsingJd(true);
    try {
      const res = await aiApi.parseJobDescription(rawJd);
      setParsedJd(res.parsed);
      void loadConsole();
    } catch (err) {
      setJdError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to parse job description with Gemini."
      );
      void loadConsole();
    } finally {
      setParsingJd(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Bot className="h-5 w-5 text-brand-indigo" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              AI Agents
            </h1>
            {health && (
              <Badge variant={health.ready ? "success" : "warning"}>
                {health.code}
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor modular Google Gemini recruitment agents, test JD parsing, and inspect execution logs.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadConsole()}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </Button>
      </div>

      {health?.gemini.warning && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-800 dark:text-amber-300 sm:text-sm"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Gemini Configuration Warning</p>
            <p className="mt-0.5">{health.gemini.warning}</p>
          </div>
        </div>
      )}

      {/* Active Agents Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {AGENT_CATALOG.map((agent) => {
          const Icon = agent.icon;
          return (
            <Card key={agent.name}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <Icon className="h-4 w-4 text-brand-indigo" />
                  <Badge variant="indigo" className="text-[10px]">
                    {agent.status}
                  </Badge>
                </div>
                <CardTitle className="pt-1 text-base">{agent.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {agent.description}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Interactive JD Parser Agent */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Agent 1: Interactive JD Parser
          </CardTitle>
          <CardDescription>
            Paste raw job description text to test structured JSON extraction via Gemini + Zod validation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <textarea
            value={rawJd}
            onChange={(e) => setRawJd(e.target.value)}
            placeholder="Paste a raw job description here (at least 30 characters)..."
            className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="indigo"
              size="sm"
              disabled={parsingJd || rawJd.trim().length < 30}
              onClick={() => void handleParseJd()}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {parsingJd ? "Parsing with Gemini..." : "Parse Job Description"}
            </Button>
            <span className="text-xs text-muted-foreground">
              Model: {health?.gemini.model ?? "gemini-3.5-flash-lite"}
            </span>
          </div>

          {jdError && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-300"
            >
              {jdError}
            </div>
          )}

          {parsedJd && (
            <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-muted/30 p-4 font-mono text-xs text-foreground">
              {JSON.stringify(parsedJd, null, 2)}
            </pre>
          )}
        </CardContent>
      </Card>

      {/* Recent Execution Logs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Recent AI Agent Runs ({runs.length})
          </CardTitle>
          <CardDescription>
            Audit history of Gemini agent executions stored in PostgreSQL.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-24 w-full" />
          ) : runs.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No agent runs recorded yet (or run migration 004_ai_screening_and_runs.sql first).
            </p>
          ) : (
            <div className="divide-y divide-border rounded-lg border border-border">
              {runs.map((run) => (
                <div
                  key={run.id}
                  className="flex flex-col justify-between gap-2 p-3 text-xs sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-semibold text-foreground">
                        {run.agentName}
                      </span>
                      <Badge
                        variant={
                          run.status === "completed"
                            ? "success"
                            : run.status === "failed"
                            ? "destructive"
                            : "warning"
                        }
                      >
                        {run.status === "completed" ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : (
                          <Clock className="h-3 w-3" />
                        )}
                        {run.status}
                      </Badge>
                      {run.modelName && (
                        <span className="text-muted-foreground">
                          {run.modelName}
                        </span>
                      )}
                    </div>
                    {run.errorMessage && (
                      <p className="text-destructive">{run.errorMessage}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 font-mono text-[11px] text-muted-foreground">
                    {run.latencyMs !== null && <span>{run.latencyMs}ms</span>}
                    <span>{formatShortDate(run.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
