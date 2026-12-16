"use client";

import * as React from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface PricingPlan {
  name: string;
  description: string;
  monthlyPrice: string;
  annualPrice: string;
  periodNote: string;
  highlighted?: boolean;
  ctaLabel: string;
  features: string[];
}

const EXAMPLE_PLANS: PricingPlan[] = [
  {
    name: "Starter",
    description: "For early-stage teams setting up structured AI screening.",
    monthlyPrice: "$49",
    annualPrice: "$39",
    periodNote: "per workspace / month",
    ctaLabel: "Start Free Workspace",
    features: [
      "Up to 5 active job postings",
      "100 AI resume screenings / month",
      "JD & Resume Parser agents",
      "Isolated company workspace (RLS)",
      "Email draft generation",
    ],
  },
  {
    name: "Growth",
    description: "For scaling talent teams running multi-role hiring pipelines.",
    monthlyPrice: "$149",
    annualPrice: "$119",
    periodNote: "per workspace / month",
    highlighted: true,
    ctaLabel: "Get Started with Growth",
    features: [
      "Unlimited active job postings",
      "1,000 AI resume screenings / month",
      "All 7 modular AI agents enabled",
      "Role-based team access (Owner, Admin, Recruiter, HM)",
      "Custom interview question rubrics",
      "Recruitment insights & funnel analytics",
    ],
  },
  {
    name: "Enterprise",
    description: "For organizations requiring custom governance and volume.",
    monthlyPrice: "Custom",
    annualPrice: "Custom",
    periodNote: "tailored annual agreement",
    ctaLabel: "Explore Enterprise Setup",
    features: [
      "Unlimited candidates & team seats",
      "Dedicated Gemini quota & throughput",
      "Full audit logs & compliance exports",
      "Custom retention & storage policies",
      "Priority onboarding support",
    ],
  },
];

export function PricingSection() {
  const [annual, setAnnual] = React.useState(true);

  return (
    <section id="pricing" className="border-t border-border bg-muted/30 py-20 sm:py-24">
      <div className="container">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="violet" className="mb-3">
            Example Pricing Plans — Illustrative
          </Badge>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Predictable pricing as your hiring scales
          </h2>
          <p className="mt-3 text-base text-muted-foreground">
            The tiers below are example SaaS plans illustrating how workspaces can be packaged. No live billing is attached in this portfolio build.
          </p>

          <div className="mt-6 inline-flex items-center rounded-lg border border-border bg-card p-1 shadow-subtle">
            <button
              type="button"
              onClick={() => setAnnual(false)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                !annual
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setAnnual(true)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors",
                annual
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              Annual <span className="ml-1 text-xs opacity-80">(Save 20%)</span>
            </button>
          </div>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {EXAMPLE_PLANS.map((plan) => {
            const price = annual ? plan.annualPrice : plan.monthlyPrice;
            return (
              <Card
                key={plan.name}
                className={cn(
                  "flex flex-col justify-between transition-shadow",
                  plan.highlighted &&
                    "border-brand-indigo ring-1 ring-brand-indigo/30 shadow-elevated"
                )}
              >
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-xl">{plan.name}</CardTitle>
                      {plan.highlighted && (
                        <Badge variant="indigo">Example Popular</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {plan.description}
                    </p>
                    <div className="pt-4">
                      <span className="text-4xl font-bold tracking-tight text-foreground">
                        {price}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {plan.periodNote}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2.5 text-sm">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-indigo" />
                          <span className="text-foreground/90">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </div>

                <CardFooter>
                  <Link
                    href="/dashboard"
                    className={cn(
                      buttonVariants({
                        variant: plan.highlighted ? "indigo" : "outline",
                        size: "default",
                      }),
                      "w-full"
                    )}
                  >
                    {plan.ctaLabel}
                  </Link>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

