export type DashboardNavIconKey =
  | "layout-dashboard"
  | "briefcase"
  | "users"
  | "file-search"
  | "calendar"
  | "bar-chart"
  | "bot"
  | "user-cog"
  | "settings";

export interface DashboardNavItem {
  title: string;
  href: string;
  icon: DashboardNavIconKey;
  badge?: string;
}

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    title: "Overview",
    href: "/dashboard",
    icon: "layout-dashboard",
  },
  {
    title: "Jobs",
    href: "/dashboard/jobs",
    icon: "briefcase",
  },
  {
    title: "Candidates",
    href: "/dashboard/candidates",
    icon: "users",
  },
  {
    title: "Resume Screening",
    href: "/dashboard/resume-screening",
    icon: "file-search",
  },
  {
    title: "Interviews",
    href: "/dashboard/interviews",
    icon: "calendar",
  },
  {
    title: "Analytics",
    href: "/dashboard/analytics",
    icon: "bar-chart",
  },
  {
    title: "AI Agents",
    href: "/dashboard/ai-agents",
    icon: "bot",
  },
  {
    title: "Team",
    href: "/dashboard/team",
    icon: "user-cog",
  },
  {
    title: "Settings",
    href: "/dashboard/settings",
    icon: "settings",
  },
];

