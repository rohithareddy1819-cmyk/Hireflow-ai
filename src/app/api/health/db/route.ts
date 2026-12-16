import { NextResponse } from "next/server";
import {
  DatabaseAccessError,
  getServerDatabaseStatus,
  resolveDevelopmentTenantContext,
} from "@/lib/supabase/server";

export async function GET() {
  const status = getServerDatabaseStatus();

  if (status.isProduction) {
    return NextResponse.json({
      connected: false,
      code: "PRODUCTION_AUTH_REQUIRED",
      message:
        "Production database access is blocked until Phase 10 authentication is implemented.",
      status: {
        environment: status.environment,
        isProduction: true,
        readyForDevQueries: false,
        missingItems: [],
      },
      setupSteps: [
        "Authentication and tenant RLS enforcement are scheduled for Phase 10.",
      ],
    });
  }

  if (!status.readyForDevQueries) {
    return NextResponse.json({
      connected: false,
      code: status.hasPublicUrl && status.hasAnonKey && status.hasServiceRoleKey
        ? "DEV_ACCESS_DISABLED"
        : "SUPABASE_NOT_CONFIGURED",
      message:
        status.hasPublicUrl && status.hasAnonKey && status.hasServiceRoleKey
          ? "Set ENABLE_DEV_TENANT_ACCESS=true in .env.local for local development queries."
          : `Missing Supabase configuration: ${status.missingItems.join(", ")}`,
      status: {
        environment: status.environment,
        isProduction: false,
        hasPublicUrl: status.hasPublicUrl,
        hasAnonKey: status.hasAnonKey,
        hasServiceRoleKey: status.hasServiceRoleKey,
        devTenantAccessEnabled: status.devTenantAccessEnabled,
        readyForDevQueries: false,
        organizationSlug: status.organizationSlug,
        missingItems: status.missingItems,
      },
      setupSteps: [
        "Run supabase/migrations/001_initial_schema.sql and 002_rls_and_functions.sql in Supabase SQL Editor.",
        "Copy .env.example to .env.local and fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY.",
        "Set ENABLE_DEV_TENANT_ACCESS=true in .env.local (local development only).",
        "Restart npm run dev and click Retry Connection.",
      ],
    });
  }

  try {
    const ctx = await resolveDevelopmentTenantContext();
    return NextResponse.json({
      connected: true,
      code: "CONNECTED",
      message: `Connected to Supabase development workspace "${ctx.organizationSlug}".`,
      status: {
        environment: status.environment,
        isProduction: false,
        hasPublicUrl: status.hasPublicUrl,
        hasAnonKey: status.hasAnonKey,
        hasServiceRoleKey: status.hasServiceRoleKey,
        devTenantAccessEnabled: status.devTenantAccessEnabled,
        readyForDevQueries: true,
        organizationSlug: ctx.organizationSlug,
        missingItems: [],
      },
      setupSteps: [],
    });
  } catch (error) {
    const err =
      error instanceof DatabaseAccessError
        ? error
        : new DatabaseAccessError(
            "DATABASE_ERROR",
            error instanceof Error ? error.message : "Connection check failed.",
            500
          );

    return NextResponse.json(
      {
        connected: false,
        code: err.code,
        message: err.message,
        status: {
          environment: status.environment,
          isProduction: false,
          hasPublicUrl: status.hasPublicUrl,
          hasAnonKey: status.hasAnonKey,
          hasServiceRoleKey: status.hasServiceRoleKey,
          devTenantAccessEnabled: status.devTenantAccessEnabled,
          readyForDevQueries: false,
          organizationSlug: status.organizationSlug,
          missingItems: status.missingItems,
        },
        setupSteps: err.setupSteps,
      },
      { status: err.statusCode }
    );
  }
}

