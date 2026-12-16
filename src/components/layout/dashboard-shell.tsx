"use client";

import * as React from "react";
import { DashboardSearchProvider } from "@/components/layout/dashboard-search-context";
import { DashboardSidebar } from "@/components/layout/sidebar";
import { DashboardTopbar } from "@/components/layout/topbar";
import { useSidebar } from "@/hooks/use-sidebar";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const {
    collapsed,
    toggleCollapsed,
    mobileOpen,
    openMobile,
    closeMobile,
  } = useSidebar(false);

  return (
    <DashboardSearchProvider>
      <div className="flex min-h-screen bg-background text-foreground">
        <DashboardSidebar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={closeMobile}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <DashboardTopbar
            onOpenMobile={openMobile}
            onToggleCollapse={toggleCollapsed}
          />
          <main className="flex-1 p-4 sm:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl space-y-6">{children}</div>
          </main>
        </div>
      </div>
    </DashboardSearchProvider>
  );
}
