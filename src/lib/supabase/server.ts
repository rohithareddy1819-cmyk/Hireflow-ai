import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  getPublicSupabaseConfig,
  isConfiguredValue,
} from "@/lib/supabase/config";

export type DatabaseAccessErrorCode =
  | "PRODUCTION_AUTH_REQUIRED"
  | "SUPABASE_NOT_CONFIGURED"
  | "DEV_ACCESS_DISABLED"
  | "DATABASE_ERROR"
  | "NOT_FOUND"
  | "VALIDATION_ERROR"
  | "CONFLICT";

export class DatabaseAccessError extends Error {
  readonly code: DatabaseAccessErrorCode;
  readonly statusCode: number;
  readonly setupSteps: string[];

  constructor(
    code: DatabaseAccessErrorCode,
    message: string,
    statusCode: number,
    setupSteps: string[] = []
  ) {
    super(message);
    this.name = "DatabaseAccessError";
    this.code = code;
    this.statusCode = statusCode;
    this.setupSteps = setupSteps;
  }
}

export interface ServerDatabaseStatus {
  environment: string;
  isProduction: boolean;
  hasPublicUrl: boolean;
  hasAnonKey: boolean;
  hasServiceRoleKey: boolean;
  devTenantAccessEnabled: boolean;
  readyForDevQueries: boolean;
  organizationSlug: string;
  missingItems: string[];
}

export function getServerDatabaseStatus(): ServerDatabaseStatus {
  const isProduction = process.env.NODE_ENV === "production";
  const publicCfg = getPublicSupabaseConfig();
  const hasServiceRoleKey = isConfiguredValue(
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const devTenantAccessEnabled =
    !isProduction && process.env.ENABLE_DEV_TENANT_ACCESS === "true";

  const missingItems: string[] = [];
  if (!publicCfg.status.hasPublicUrl) {
    missingItems.push("NEXT_PUBLIC_SUPABASE_URL");
  }
  if (!publicCfg.status.hasAnonKey) {
    missingItems.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  if (!hasServiceRoleKey) {
    missingItems.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!isProduction && !devTenantAccessEnabled) {
    missingItems.push("ENABLE_DEV_TENANT_ACCESS=true (local dev only)");
  }

  return {
    environment: process.env.NODE_ENV ?? "development",
    isProduction,
    hasPublicUrl: publicCfg.status.hasPublicUrl,
    hasAnonKey: publicCfg.status.hasAnonKey,
    hasServiceRoleKey,
    devTenantAccessEnabled,
    readyForDevQueries:
      !isProduction &&
      publicCfg.status.isPublicConfigured &&
      hasServiceRoleKey &&
      devTenantAccessEnabled,
    organizationSlug:
      process.env.DEV_ORGANIZATION_SLUG?.trim() || "hireflow-dev-workspace",
    missingItems,
  };
}

/**
 * Production fails closed until Phase 10 authentication & org membership checks exist.
 * Development access requires explicit opt-in via ENABLE_DEV_TENANT_ACCESS=true
 * and valid Supabase environment credentials.
 */
export function assertDevelopmentDatabaseAccess(): {
  url: string;
  serviceRoleKey: string;
  organizationSlug: string;
  organizationName: string;
} {
  if (process.env.NODE_ENV === "production") {
    throw new DatabaseAccessError(
      "PRODUCTION_AUTH_REQUIRED",
      "Production database access is blocked because authentication and organization membership enforcement are scheduled for Phase 10.",
      401,
      [
        "Implement Supabase Auth and organization membership verification (Phase 10) before enabling production database access.",
        "Do not bypass authentication in production.",
      ]
    );
  }

  const publicCfg = getPublicSupabaseConfig();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (
    !publicCfg.url ||
    !publicCfg.status.hasAnonKey ||
    !isConfiguredValue(serviceRoleKey)
  ) {
    const missing: string[] = [];
    if (!publicCfg.url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!publicCfg.status.hasAnonKey) {
      missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    }
    if (!isConfiguredValue(serviceRoleKey)) {
      missing.push("SUPABASE_SERVICE_ROLE_KEY");
    }

    throw new DatabaseAccessError(
      "SUPABASE_NOT_CONFIGURED",
      `Supabase credentials are not configured (${missing.join(", ")}).`,
      503,
      [
        "Create a Supabase project and run the SQL migrations in supabase/migrations/.",
        "Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
        "Set ENABLE_DEV_TENANT_ACCESS=true in .env.local for local development access.",
        "Restart the Next.js development server.",
      ]
    );
  }

  if (process.env.ENABLE_DEV_TENANT_ACCESS !== "true") {
    throw new DatabaseAccessError(
      "DEV_ACCESS_DISABLED",
      "Development database access is disabled. Set ENABLE_DEV_TENANT_ACCESS=true in .env.local to allow local server-side database access prior to Phase 10 Auth.",
      403,
      [
        "Add ENABLE_DEV_TENANT_ACCESS=true to your local .env.local file.",
        "Restart the development server.",
      ]
    );
  }

  const rawSlug =
    process.env.DEV_ORGANIZATION_SLUG?.trim().toLowerCase() ||
    "hireflow-dev-workspace";
  const safeSlug = rawSlug.replace(/[^a-z0-9-]/g, "-") || "hireflow-dev-workspace";
  const orgName =
    process.env.DEV_ORGANIZATION_NAME?.trim() || "HireFlow Dev Workspace";

  return {
    url: publicCfg.url,
    serviceRoleKey: serviceRoleKey.trim(),
    organizationSlug: safeSlug,
    organizationName: orgName,
  };
}

export function createServiceRoleSupabaseClient(): SupabaseClient {
  const { url, serviceRoleKey } = assertDevelopmentDatabaseAccess();

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Resolves the active development organization record by slug (never a hardcoded UUID).
 * Creates the dev organization row on first local use if it does not yet exist.
 */
export async function resolveDevelopmentTenantContext(): Promise<{
  supabase: SupabaseClient;
  organizationId: string;
  organizationSlug: string;
  organizationName: string;
}> {
  const { organizationSlug, organizationName } =
    assertDevelopmentDatabaseAccess();
  const supabase = createServiceRoleSupabaseClient();

  const { data: existing, error: selectError } = await supabase
    .from("organizations")
    .select("id, name, slug")
    .eq("slug", organizationSlug)
    .maybeSingle();

  if (selectError) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to query organizations table: ${selectError.message}`,
      500,
      [
        "Verify that supabase/migrations/001_initial_schema.sql and 002_rls_and_functions.sql have been executed in your Supabase SQL Editor.",
      ]
    );
  }

  if (existing) {
    return {
      supabase,
      organizationId: existing.id,
      organizationSlug: existing.slug,
      organizationName: existing.name,
    };
  }

  const { data: created, error: insertError } = await supabase
    .from("organizations")
    .insert({
      name: organizationName,
      slug: organizationSlug,
    })
    .select("id, name, slug")
    .single();

  if (insertError || !created) {
    throw new DatabaseAccessError(
      "DATABASE_ERROR",
      `Failed to initialize development organization "${organizationSlug}": ${insertError?.message ?? "Unknown error"}`,
      500
    );
  }

  return {
    supabase,
    organizationId: created.id,
    organizationSlug: created.slug,
    organizationName: created.name,
  };
}

