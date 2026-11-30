import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { serverEnv } from "@/lib/env";

let admin: SupabaseClient | undefined;

/**
 * Service-role client: bypasses RLS. Only for Storage and account deletion, and only
 * after the caller has been authorized. The `server-only` import makes the build fail
 * if this ever reaches a client bundle.
 */
export function supabaseAdmin(): SupabaseClient {
  const env = serverEnv();
  admin ??= createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return admin;
}
