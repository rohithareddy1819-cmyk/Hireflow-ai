export interface SupabasePublicConfigStatus {
  hasPublicUrl: boolean;
  hasAnonKey: boolean;
  isPublicConfigured: boolean;
}

export function isConfiguredValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (
    trimmed.includes("your-project-id") ||
    trimmed.includes("your-supabase-") ||
    trimmed.includes("placeholder")
  ) {
    return false;
  }
  return true;
}

export function isValidHttpUrl(value: string | undefined): value is string {
  if (!isConfiguredValue(value)) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getPublicSupabaseConfig(): {
  url: string | null;
  anonKey: string | null;
  status: SupabasePublicConfigStatus;
} {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const rawAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const hasPublicUrl = isValidHttpUrl(rawUrl);
  const hasAnonKey = isConfiguredValue(rawAnon);

  return {
    url: hasPublicUrl ? rawUrl.trim() : null,
    anonKey: hasAnonKey ? rawAnon.trim() : null,
    status: {
      hasPublicUrl,
      hasAnonKey,
      isPublicConfigured: hasPublicUrl && hasAnonKey,
    },
  };
}

