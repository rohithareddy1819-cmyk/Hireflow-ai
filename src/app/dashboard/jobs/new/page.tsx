import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { JobForm } from "@/components/jobs/job-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Create Job",
};

export default function CreateJobPage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/jobs"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-3 -ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Job Management
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Create New Job
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Define role details, compensation, and qualifications. Save as draft or publish immediately.
        </p>
      </div>

      <JobForm mode="create" />
    </div>
  );
}

