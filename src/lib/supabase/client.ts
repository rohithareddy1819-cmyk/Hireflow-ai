import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseConfig } from "@/lib/supabase/config";

export function createBrowserSupabaseClient() {
  const { url, anonKey, status } = getPublicSupabaseConfig();

  if (!status.isPublicConfigured || !url || !anonKey) {
    throw new Error(
      "Supabase public credentials (NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY) are not configured."
    );
  }

  return createBrowserClient(url, anonKey);
}

