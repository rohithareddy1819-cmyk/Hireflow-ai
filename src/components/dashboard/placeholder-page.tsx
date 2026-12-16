import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, Construction } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PlaceholderPageProps {
  title: string;
  description: string;
  phaseLabel: string;
  icon: LucideIcon;
  plannedCapabilities: string[];
  previewSlot?: React.ReactNode;
}

export function DashboardPlaceholderPage({
  title,
  description,
  phaseLabel,
  icon: Icon,
  plannedCapabilities,
  previewSlot,
}: PlaceholderPageProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {title}
            </h1>
            <Badge variant="indigo">{phaseLabel}</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>

        <Link
          href="/dashboard"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Overview
        </Link>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-indigo/10 text-brand-indigo">
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <span>Module Placeholder — UI Route Ready</span>
                <Construction className="h-4 w-4 text-amber-500" />
              </CardTitle>
              <CardDescription>
                This navigation route is active in Phase 1. Backend persistence and AI integration will be wired in upcoming phases.
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Planned Capabilities
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {plannedCapabilities.map((item) => (
                <li
                  key={item}
                  className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-foreground"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      {previewSlot}
    </div>
  );
}

