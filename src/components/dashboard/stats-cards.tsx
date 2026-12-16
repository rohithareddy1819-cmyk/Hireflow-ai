import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  FolderCheck,
  Minus,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import type { DashboardStatItem } from "@/types/recruitment";

const STAT_ICONS: Record<DashboardStatItem["iconKey"], typeof Briefcase> = {
  briefcase: Briefcase,
  "folder-check": FolderCheck,
  users: Users,
  "check-circle": CheckCircle2,
  calendar: Calendar,
  award: Award,
};

interface StatsCardsProps {
  stats: DashboardStatItem[];
  loading?: boolean;
}

export function StatsCards({ stats, loading = false }: StatsCardsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Card key={idx}>
            <CardContent className="space-y-3 p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <section aria-label="Key Recruitment Metrics">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((stat) => {
          const Icon = STAT_ICONS[stat.iconKey];
          const isPositive = stat.trendDirection === "up";
          const isNegative = stat.trendDirection === "down";

          return (
            <Card
              key={stat.id}
              className="transition-shadow hover:shadow-elevated"
            >
              <CardContent className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {stat.label}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-indigo/10 text-brand-indigo">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-bold tracking-tight text-foreground">
                      {stat.value.toLocaleString()}
                    </span>

                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                        isPositive &&
                          "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                        isNegative &&
                          "bg-red-500/10 text-red-700 dark:text-red-300",
                        !isPositive &&
                          !isNegative &&
                          "bg-muted text-muted-foreground"
                      )}
                    >
                      {isPositive && <TrendingUp className="h-3 w-3" />}
                      {isNegative && <TrendingDown className="h-3 w-3" />}
                      {!isPositive && !isNegative && (
                        <Minus className="h-3 w-3" />
                      )}
                      {stat.changeLabel}
                    </span>
                  </div>
                </div>

                <div className="mt-3 border-t border-border/70 pt-2.5">
                  <p className="text-[11px] font-medium text-foreground/80">
                    {stat.comparisonText}
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {stat.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
