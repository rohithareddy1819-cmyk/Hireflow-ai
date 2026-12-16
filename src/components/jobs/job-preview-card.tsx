import { MapPin, Users } from "lucide-react";
import { JobStatusBadge } from "@/components/jobs/job-status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatShortDate } from "@/lib/validators/job";
import type { Job } from "@/types/recruitment";

export function JobPreviewCard({ job }: { job: Job }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{job.title}</CardTitle>
          <JobStatusBadge status={job.status} />
        </div>
        <p className="text-xs text-muted-foreground">
          {job.department} &middot; {job.employmentType}
        </p>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <div className="flex items-center gap-1.5 text-muted-foreground">
          <MapPin className="h-3.5 w-3.5" />
          <span>{job.location}</span>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-3">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <Users className="h-3.5 w-3.5 text-brand-indigo" />
            <strong className="font-mono text-foreground">
              {job.applicationsCount}
            </strong>{" "}
            sample applications
          </span>
          <Badge variant="outline">Posted {formatShortDate(job.createdAt)}</Badge>
        </div>
      </CardContent>
    </Card>
  );
}

