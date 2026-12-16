import Link from "next/link";
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  FileCheck2,
  UserPlus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ActivityCategory, SampleActivityItem } from "@/types/recruitment";

const ACTIVITY_META: Record<
  ActivityCategory,
  { icon: typeof UserPlus; iconClass: string }
> = {
  candidate_applied: {
    icon: UserPlus,
    iconClass: "bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  screening_completed: {
    icon: FileCheck2,
    iconClass: "bg-brand-indigo/10 text-brand-indigo",
  },
  candidate_shortlisted: {
    icon: CheckCircle2,
    iconClass: "bg-brand-violet/10 text-brand-violet",
  },
  interview_scheduled: {
    icon: Calendar,
    iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  job_published: {
    icon: Briefcase,
    iconClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  candidate_hired: {
    icon: Award,
    iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
};

export function ActivityFeed({
  activities,
}: {
  activities: SampleActivityItem[];
}) {
  return (
    <Card className="flex h-full flex-col">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle>Recent Recruitment Activity</CardTitle>
          <CardDescription className="mt-1">
            Sample events across jobs, screening, and candidate stages.
          </CardDescription>
        </div>
        <Link
          href="/dashboard/activity"
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-brand-indigo hover:underline"
        >
          View all activity
          <ArrowRight className="h-3 w-3" />
        </Link>
      </CardHeader>

      <CardContent className="flex-1">
        <ul className="space-y-3.5">
          {activities.map((item) => {
            const meta = ACTIVITY_META[item.category];
            const Icon = meta.icon;
            return (
              <li
                key={item.id}
                className="flex items-start gap-3 border-b border-border/70 pb-3.5 last:border-b-0 last:pb-0"
              >
                <span
                  className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${meta.iconClass}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-foreground sm:text-sm">
                      {item.title}
                    </p>
                    <span className="text-[11px] text-muted-foreground">
                      {item.timestampLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                  <Badge variant="secondary" className="mt-1.5 text-[10px]">
                    {item.relatedEntity}
                  </Badge>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
