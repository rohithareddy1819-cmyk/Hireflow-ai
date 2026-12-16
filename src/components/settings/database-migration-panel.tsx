"use client";

import * as React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Sprout,
  Upload,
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
import {
  ApiClientError,
  dbAdminApi,
  type DbHealthResponse,
  type MigrationReportResponse,
  type SeedApiResponse,
} from "@/services/api-client";
import {
  downloadLocalStorageBackupJson,
  type LocalStorageSnapshot,
  readLocalStorageSnapshot,
} from "@/services/local-storage-export";
import { cn } from "@/lib/utils";

export function DatabaseMigrationPanel() {
  const [health, setHealth] = React.useState<DbHealthResponse | null>(null);
  const [loadingHealth, setLoadingHealth] = React.useState(true);
  const [snapshot, setSnapshot] = React.useState<LocalStorageSnapshot>({
    jobs: [],
    candidates: [],
    hasData: false,
  });

  const [seedBusy, setSeedBusy] = React.useState(false);
  const [seedResult, setSeedResult] = React.useState<
    SeedApiResponse["result"] | null
  >(null);

  const [migrateBusy, setMigrateBusy] = React.useState(false);
  const [overwriteConfirmed, setOverwriteConfirmed] = React.useState(false);
  const [migrationReport, setMigrationReport] = React.useState<
    MigrationReportResponse["report"] | null
  >(null);

  const [actionError, setActionError] = React.useState<{
    message: string;
    steps: string[];
  } | null>(null);

  const loadHealth = React.useCallback(async () => {
    setLoadingHealth(true);
    try {
      const res = await dbAdminApi.checkHealth();
      setHealth(res);
    } catch {
      setHealth({
        connected: false,
        code: "REQUEST_FAILED",
        message: "Could not reach /api/health/db endpoint.",
        status: {
          environment: "unknown",
          isProduction: false,
          readyForDevQueries: false,
          missingItems: [],
        },
        setupSteps: [],
      });
    } finally {
      setLoadingHealth(false);
    }
  }, []);

  React.useEffect(() => {
    void loadHealth();
    setSnapshot(readLocalStorageSnapshot());
  }, [loadHealth]);

  const handleSeed = async () => {
    setSeedBusy(true);
    setActionError(null);
    setSeedResult(null);
    try {
      const res = await dbAdminApi.seedSampleData();
      setSeedResult(res);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionError({ message: err.message, steps: err.setupSteps });
      } else {
        setActionError({
          message: "Failed to seed development database.",
          steps: [],
        });
      }
    } finally {
      setSeedBusy(false);
    }
  };

  const handleExportLocal = () => {
    downloadLocalStorageBackupJson(snapshot);
  };

  const handleImportToDatabase = async () => {
    if (!snapshot.hasData) return;
    setMigrateBusy(true);
    setActionError(null);
    setMigrationReport(null);

    try {
      const report = await dbAdminApi.importLocalStorageData({
        jobs: snapshot.jobs,
        candidates: snapshot.candidates,
        mode: overwriteConfirmed ? "overwrite_confirmed" : "skip_existing",
      });
      setMigrationReport(report);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setActionError({ message: err.message, steps: err.setupSteps });
      } else {
        setActionError({
          message: "Failed to import localStorage data to Supabase.",
          steps: [],
        });
      }
    } finally {
      setMigrateBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-indigo" />
              <CardTitle className="text-base">
                Supabase PostgreSQL Status
              </CardTitle>
              {health && (
                <Badge variant={health.connected ? "success" : "warning"}>
                  {health.connected ? "Connected" : health.code}
                </Badge>
              )}
            </div>
            <CardDescription className="mt-1">
              Server-side PostgreSQL connection, environment validation, and development-only guard status.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadHealth()}
            disabled={loadingHealth}
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", loadingHealth && "animate-spin")}
            />
            Retry Connection
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {loadingHealth ? (
            <Skeleton className="h-20 w-full" />
          ) : health ? (
            <div className="space-y-3">
              <div
                className={cn(
                  "flex items-start gap-2.5 rounded-lg border p-3.5 text-sm",
                  health.connected
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
                    : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                )}
              >
                {health.connected ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <div className="space-y-1">
                  <p className="font-medium">{health.message}</p>
                  <p className="text-xs opacity-90">
                    Environment: <code>{health.status.environment}</code>
                    {health.status.organizationSlug
                      ? ` · Dev Org Slug: ${health.status.organizationSlug}`
                      : ""}
                  </p>
                </div>
              </div>

              {health.setupSteps.length > 0 && (
                <div className="rounded-lg border border-border bg-muted/30 p-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Required Setup Steps
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-5 text-xs text-foreground/90 sm:text-sm">
                    {health.setupSteps.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300"
        >
          <p className="font-semibold">{actionError.message}</p>
          {actionError.steps.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs">
              {actionError.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Development Seeding */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sprout className="h-4 w-4 text-brand-indigo" />
            <CardTitle className="text-base">
              Development Sample Data Seeding
            </CardTitle>
          </div>
          <CardDescription>
            Safely inserts synthetic sample jobs and candidates into your Supabase dev workspace while skipping duplicates.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="indigo"
              size="sm"
              disabled={seedBusy || !health?.connected}
              onClick={() => void handleSeed()}
            >
              <Sprout className="h-3.5 w-3.5" />
              {seedBusy ? "Seeding Database..." : "Seed Sample Data"}
            </Button>
            {!health?.connected && (
              <span className="text-xs text-muted-foreground">
                Connect Supabase above before seeding.
              </span>
            )}
          </div>

          {seedResult && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-300">
              Seeded workspace <strong>{seedResult.organizationSlug}</strong>:{" "}
              {seedResult.insertedJobs} jobs inserted ({seedResult.skippedJobs}{" "}
              skipped), {seedResult.insertedCandidates} candidates inserted (
              {seedResult.skippedCandidates} skipped).
            </div>
          )}
        </CardContent>
      </Card>

      {/* Safe localStorage Migration */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-brand-indigo" />
            <CardTitle className="text-base">
              Safe localStorage-to-Supabase Migration
            </CardTitle>
          </div>
          <CardDescription>
            Export your existing browser localStorage jobs and candidates or import them into PostgreSQL without erasing localStorage.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/30 p-3.5 text-xs sm:text-sm">
            Detected in browser localStorage:{" "}
            <strong className="text-foreground">
              {snapshot.jobs.length} jobs
            </strong>{" "}
            and{" "}
            <strong className="text-foreground">
              {snapshot.candidates.length} candidates
            </strong>
            .
          </div>

          <label className="flex items-start gap-2.5 text-xs text-muted-foreground sm:text-sm">
            <input
              type="checkbox"
              checked={overwriteConfirmed}
              onChange={(e) => setOverwriteConfirmed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-input accent-brand-indigo"
            />
            <span>
              <strong className="text-foreground">
                Confirm overwrite for matching records
              </strong>{" "}
              (Leave unchecked to safely skip existing records in Supabase).
            </span>
          </label>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!snapshot.hasData}
              onClick={handleExportLocal}
            >
              <Download className="h-3.5 w-3.5" />
              Export localStorage JSON
            </Button>

            <Button
              type="button"
              variant="indigo"
              size="sm"
              disabled={!snapshot.hasData || !health?.connected || migrateBusy}
              onClick={() => void handleImportToDatabase()}
            >
              <Upload className="h-3.5 w-3.5" />
              {migrateBusy ? "Migrating..." : "Import to Supabase"}
            </Button>
          </div>

          {migrationReport && (
            <div className="space-y-2 rounded-lg border border-border bg-card p-4 text-xs">
              <p className="font-semibold text-foreground">Migration Summary</p>
              <p className="text-muted-foreground">
                Jobs: {migrationReport.importedJobs} imported,{" "}
                {migrationReport.updatedJobs} updated,{" "}
                {migrationReport.skippedJobs} skipped,{" "}
                {migrationReport.failedJobs} failed.
              </p>
              <p className="text-muted-foreground">
                Candidates: {migrationReport.importedCandidates} imported,{" "}
                {migrationReport.updatedCandidates} updated,{" "}
                {migrationReport.skippedCandidates} skipped,{" "}
                {migrationReport.failedCandidates} failed.
              </p>
              {migrationReport.errors.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-destructive">
                  {migrationReport.errors.map((errMsg, idx) => (
                    <li key={idx}>{errMsg}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

