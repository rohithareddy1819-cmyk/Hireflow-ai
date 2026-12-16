import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { MarketingFooter } from "@/components/marketing/footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy policy placeholder for HireFlow AI.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingNavbar />
      <main className="container max-w-3xl flex-1 py-16">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "mb-6 -ml-3"
          )}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <Badge variant="outline" className="mb-3">
          Legal Placeholder Document
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 2026 &middot; Placeholder policy for portfolio &amp; development use.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Information Collected
            </h2>
            <p>
              HireFlow AI collects account registration details (name, work email, role, and company workspace metadata) alongside job descriptions, candidate resumes, and recruitment activity logs uploaded by authorized workspace members.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. Multi-Tenant Isolation &amp; Storage
            </h2>
            <p>
              All workspace data is scoped by an organization identifier and protected by PostgreSQL Row Level Security (RLS). Uploaded resume files are stored in private object storage buckets accessible only to authenticated members of the owning organization.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. AI Processing &amp; Fairness
            </h2>
            <p>
              Job descriptions and resumes are processed server-side via Google Gemini APIs to extract structured attributes and compute job-related alignment scores. Prompts explicitly instruct models not to evaluate protected characteristics.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. Notice
            </h2>
            <p>
              This page is a placeholder template provided as part of the HireFlow AI application structure. Before commercial production deployment, replace this text with legal-counsel-approved privacy terms.
            </p>
          </section>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

