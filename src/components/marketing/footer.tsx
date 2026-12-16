import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="container py-12 sm:py-16">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <BrandLogo href="/" />
            <p className="text-sm leading-relaxed text-muted-foreground">
              Multi-tenant AI recruitment automation platform built for transparent, human-centered hiring.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Product</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/#features" className="hover:text-foreground">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-foreground">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#ai-agents" className="hover:text-foreground">
                  AI Agents
                </Link>
              </li>
              <li>
                <Link href="/#pricing" className="hover:text-foreground">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Workspace</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/dashboard" className="hover:text-foreground">
                  Dashboard Overview
                </Link>
              </li>
              <li>
                <Link href="/dashboard/jobs" className="hover:text-foreground">
                  Jobs
                </Link>
              </li>
              <li>
                <Link href="/dashboard/candidates" className="hover:text-foreground">
                  Candidates
                </Link>
              </li>
              <li>
                <Link href="/dashboard/ai-agents" className="hover:text-foreground">
                  AI Agents
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground">Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-muted-foreground">
              <li>
                <Link href="/privacy" className="hover:text-foreground">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-foreground">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-foreground">
                  Security &amp; AI FAQ
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center">
          <p>&copy; {new Date().getFullYear()} HireFlow AI. All rights reserved.</p>
          <p>
            Built with Next.js, Supabase, PostgreSQL RLS, and Google Gemini.
          </p>
        </div>
      </div>
    </footer>
  );
}

