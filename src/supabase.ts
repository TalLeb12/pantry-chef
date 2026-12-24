import { createClient } from "@supabase/supabase-js";

// Only public values reach the browser (see vite.config.ts).
export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  // "implicit": confirm and reset links work even when opened in a different browser than the one that asked.
  { auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
);
