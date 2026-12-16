import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CandidateForm } from "@/components/candidates/candidate-form";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Add Candidate",
};

export default function NewCandidatePage() {
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/dashboard/candidates"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-3 -ml-2"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Candidate Management
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Add Candidate
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Enter candidate profile details, skills, education, and link them to active or draft jobs.
        </p>
      </div>

      <CandidateForm mode="create" />
    </div>
  );
}

