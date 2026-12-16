"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Menu,
  PanelLeft,
  Search,
  UserCircle2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { useDashboardSearch } from "@/components/layout/dashboard-search-context";
import { DASHBOARD_NAV_ITEMS } from "@/config/navigation";
import { DEVELOPMENT_SAMPLE_DASHBOARD } from "@/lib/sample-data";
import { getCandidateFullName } from "@/lib/validators/candidate";
import {
  CANDIDATES_UPDATED_EVENT,
  candidatesApi,
  JOBS_UPDATED_EVENT,
  jobsApi,
} from "@/services/api-client";
import type { Candidate, Job } from "@/types/recruitment";

interface TopbarProps {
  onOpenMobile: () => void;
  onToggleCollapse: () => void;
}

export function DashboardTopbar({
  onOpenMobile,
  onToggleCollapse,
}: TopbarProps) {
  const { searchQuery, setSearchQuery } = useDashboardSearch();
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [profileOpen, setProfileOpen] = React.useState(false);
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [candidates, setCandidates] = React.useState<Candidate[]>([]);

  React.useEffect(() => {
    const syncRepos = async () => {
      try {
        const [dbJobs, dbCandidates] = await Promise.all([
          jobsApi.listJobs(),
          candidatesApi.listCandidates(),
        ]);
        setJobs(dbJobs);
        setCandidates(dbCandidates);
      } catch {
        setJobs([]);
        setCandidates([]);
      }
    };
    void syncRepos();
    const handleSync = () => {
      void syncRepos();
    };
    window.addEventListener(JOBS_UPDATED_EVENT, handleSync);
    window.addEventListener(CANDIDATES_UPDATED_EVENT, handleSync);
    return () => {
      window.removeEventListener(JOBS_UPDATED_EVENT, handleSync);
      window.removeEventListener(CANDIDATES_UPDATED_EVENT, handleSync);
    };
  }, []);

  const notifications = DEVELOPMENT_SAMPLE_DASHBOARD.notifications;
  const unreadCount = notifications.filter((n) => n.unread).length;

  const filteredQuickLinks = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const navMatches = DASHBOARD_NAV_ITEMS.filter((item) =>
      item.title.toLowerCase().includes(q)
    ).map((item) => ({
      label: item.title,
      sublabel: "Navigation page",
      href: item.href,
    }));

    const jobMatches = jobs
      .filter((job) => job.title.toLowerCase().includes(q))
      .map((job) => ({
        label: job.title,
        sublabel: `Job · ${job.department}`,
        href: `/dashboard/jobs/${job.id}`,
      }));

    const candidateMatches = candidates
      .filter((cand) =>
        getCandidateFullName(cand).toLowerCase().includes(q)
      )
      .map((cand) => ({
        label: getCandidateFullName(cand),
        sublabel: `Candidate · ${cand.currentRole}`,
        href: `/dashboard/candidates/${cand.id}`,
      }));

    return [...navMatches, ...jobMatches, ...candidateMatches].slice(0, 6);
  }, [searchQuery, jobs, candidates]);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-card/90 px-4 backdrop-blur-md sm:px-6">
      <div className="flex flex-1 items-center gap-3">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Open navigation menu"
          onClick={onOpenMobile}
          className="lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Toggle sidebar width"
          onClick={onToggleCollapse}
          className="hidden text-muted-foreground lg:inline-flex"
        >
          <PanelLeft className="h-4 w-4" />
        </Button>

        {/* Search Bar */}
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search pages or sample jobs..."
            aria-label="Search workspace preview"
            className="h-9 bg-background pl-9 pr-8 text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-lg border border-border bg-popover p-2 shadow-elevated">
              {filteredQuickLinks.length > 0 ? (
                <ul className="space-y-1">
                  {filteredQuickLinks.map((match) => (
                    <li key={`${match.href}-${match.label}`}>
                      <Link
                        href={match.href}
                        onClick={() => setSearchQuery("")}
                        className="flex items-center justify-between rounded-md px-3 py-2 text-sm hover:bg-muted"
                      >
                        <span className="font-medium text-foreground">
                          {match.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {match.sublabel}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  No matching pages or sample jobs for &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        <Badge variant="outline" className="hidden sm:inline-flex text-[11px]">
          Sample UI Preview
        </Badge>

        <ThemeToggle />

        {/* Notification Popover */}
        <div className="relative">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Toggle sample notifications"
            aria-expanded={notifOpen}
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative h-9 w-9 text-muted-foreground hover:text-foreground"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-indigo" />
            )}
          </Button>

          {notifOpen && (
            <div className="absolute right-0 top-11 z-40 w-80 rounded-xl border border-border bg-popover p-3 shadow-elevated">
              <div className="mb-2 flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-foreground">
                  Notifications (Sample Data)
                </span>
                <Badge variant="secondary" className="text-[10px]">
                  Preview
                </Badge>
              </div>
              <div className="space-y-2">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-border/70 bg-background/60 p-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[10px] text-muted-foreground">
                        {item.timeAgo}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Profile Placeholder */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-left transition-colors hover:bg-muted"
          >
            <UserCircle2 className="h-5 w-5 text-brand-indigo" />
            <div className="hidden md:block">
              <p className="text-xs font-semibold leading-none text-foreground">
                Workspace Preview
              </p>
              <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
                Auth in final phase
              </p>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-12 z-40 w-64 rounded-xl border border-border bg-popover p-3 shadow-elevated">
              <p className="text-xs font-semibold text-foreground">
                Profile Placeholder
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                No user session is active in Phase 1. Authentication and role-based profiles will be added in the final phase.
              </p>
              <div className="mt-3 border-t border-border pt-2 flex flex-col gap-1">
                <Link
                  href="/dashboard/settings"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                >
                  Settings (Placeholder)
                </Link>
                <Link
                  href="/"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  Back to Landing Page
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

