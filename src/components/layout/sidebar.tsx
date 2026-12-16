"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  Briefcase,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileSearch,
  LayoutDashboard,
  Settings,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import {
  DASHBOARD_NAV_ITEMS,
  type DashboardNavIconKey,
} from "@/config/navigation";
import { cn } from "@/lib/utils";

const NAV_ICONS: Record<DashboardNavIconKey, typeof LayoutDashboard> = {
  "layout-dashboard": LayoutDashboard,
  briefcase: Briefcase,
  users: Users,
  "file-search": FileSearch,
  calendar: Calendar,
  "bar-chart": BarChart3,
  bot: Bot,
  "user-cog": UserCog,
  settings: Settings,
};

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const renderNavLinks = (isMobile = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Dashboard Sidebar">
      {DASHBOARD_NAV_ITEMS.map((item) => {
        const Icon = NAV_ICONS[item.icon];
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={isMobile ? onCloseMobile : undefined}
            title={collapsed && !isMobile ? item.title : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-brand-indigo/10 text-brand-indigo dark:bg-brand-indigo/20 dark:text-indigo-300"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
              collapsed && !isMobile && "justify-center px-2"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 shrink-0",
                isActive
                  ? "text-brand-indigo dark:text-indigo-300"
                  : "text-muted-foreground group-hover:text-foreground"
              )}
            />
            {(!collapsed || isMobile) && (
              <span className="truncate">{item.title}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-border bg-card lg:flex lg:flex-col lg:shrink-0 transition-[width] duration-200",
          collapsed ? "lg:w-[72px]" : "lg:w-64"
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center border-b border-border px-4",
            collapsed ? "justify-center" : "justify-between"
          )}
        >
          <BrandLogo href="/" compact={collapsed} />
          {!collapsed && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Collapse sidebar"
              onClick={onToggleCollapse}
              className="h-8 w-8 text-muted-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          )}
        </div>

        {renderNavLinks(false)}

        <div className="border-t border-border p-3 space-y-2">
          {collapsed ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Expand sidebar"
              onClick={onToggleCollapse}
              className="w-full text-muted-foreground"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          ) : (
            <div className="rounded-lg border border-border bg-muted/40 p-3">
              <p className="text-xs font-semibold text-foreground">
                Phase 1 Foundation
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                UI shell with static sample data. Auth &amp; DB connect in later phases.
              </p>
              <Link
                href="/"
                className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-indigo hover:underline"
              >
                Public Landing Page
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-brand-navy/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-elevated">
            <div className="flex h-16 items-center justify-between border-b border-border px-4">
              <BrandLogo href="/" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close navigation menu"
                onClick={onCloseMobile}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>
            {renderNavLinks(true)}
            <div className="border-t border-border p-4">
              <Link
                href="/"
                onClick={onCloseMobile}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-brand-indigo hover:underline"
              >
                Return to Landing Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

