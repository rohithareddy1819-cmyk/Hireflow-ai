import type { Metadata } from "next";
import { Settings } from "lucide-react";
import { DatabaseMigrationPanel } from "@/components/settings/database-migration-panel";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Settings & Database Setup",
};

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <Settings className="h-5 w-5 text-brand-indigo" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Settings &amp; Database
            </h1>
            <Badge variant="indigo">Phase 5 Integration</Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Verify Supabase PostgreSQL connectivity, seed development sample data, or safely migrate browser localStorage records.
          </p>
        </div>
      </div>

      <DatabaseMigrationPanel />
    </div>
  );
}
