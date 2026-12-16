"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface DatabaseConnectionBannerProps {
  title?: string;
  message: string;
  code?: string;
  setupSteps?: string[];
  onRetry?: () => void;
  retrying?: boolean;
}

export function DatabaseConnectionBanner({
  title = "Supabase Database Connection Required",
  message,
  code,
  setupSteps = [],
  onRetry,
  retrying = false,
}: DatabaseConnectionBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-foreground">{title}</h2>
              {code && (
                <Badge variant="warning" className="font-mono text-[10px]">
                  {code}
                </Badge>
              )}
            </div>
            <p className="text-xs leading-relaxed text-foreground/90 sm:text-sm">
              {message}
            </p>
            {setupSteps.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
                {setupSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {onRetry && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRetry}
              disabled={retrying}
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", retrying && "animate-spin")}
              />
              {retrying ? "Retrying..." : "Retry"}
            </Button>
          )}
          <Link
            href="/dashboard/settings"
            className={cn(buttonVariants({ variant: "indigo", size: "sm" }))}
          >
            <Settings className="h-3.5 w-3.5" />
            Database Setup
          </Link>
        </div>
      </div>
    </div>
  );
}

