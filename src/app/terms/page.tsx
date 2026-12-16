import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { MarketingNavbar } from "@/components/marketing/navbar";
import { MarketingFooter } from "@/components/marketing/footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms and conditions placeholder for HireFlow AI.",
};

export default function TermsPage() {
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
          Terms and Conditions
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: December 2026 &middot; Placeholder terms for portfolio &amp; development use.
        </p>

        <div className="mt-8 space-y-6 text-sm leading-relaxed text-muted-foreground">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Acceptable Use
            </h2>
            <p>
              Organizations using HireFlow AI agree to upload only candidate data they have lawful authority to process and to maintain accurate team role permissions within their workspace.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. Human-in-the-Loop Responsibility
            </h2>
            <p>
              AI-generated scores, rankings, interview questions, and communication drafts are decision-support outputs. Organizations and human recruiters remain solely responsible for final hiring decisions and candidate communications.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Account Security
            </h2>
            <p>
              Workspace administrators are responsible for managing member access, safeguarding credentials, and reviewing audit logs for anomalous activity.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              4. Notice
            </h2>
            <p>
              This document is a placeholder template included for HireFlow AI route completeness. Replace with counsel-reviewed terms prior to commercial launch.
            </p>
          </section>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}

