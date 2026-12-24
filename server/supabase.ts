import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { setting } from "./env";

const noSession = { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false };

/** Acts as the signed-in user, so row-level security applies to every query. */
export function userClient(accessToken: string): SupabaseClient {
  return createClient(setting("SUPABASE_URL"), setting("SUPABASE_PUBLISHABLE_KEY"), {
    auth: noSession,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Not signed in: used only for sign-up and sign-in. */
export function publicClient(): SupabaseClient {
  return createClient(setting("SUPABASE_URL"), setting("SUPABASE_PUBLISHABLE_KEY"), { auth: noSession });
}

/**
 * Bypasses row-level security. Used ONLY to call the two username lookups
 * (email_for_username, is_username_taken). Never use it to read or write user data.
 */
export function usernameLookupClient(): SupabaseClient {
  return createClient(setting("SUPABASE_URL"), setting("SUPABASE_SECRET_KEY"), { auth: noSession });
}
