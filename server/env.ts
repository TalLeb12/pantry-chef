/** Reads a setting from .env (locally) or the Netlify site settings (deployed). Never log the value. */
export function setting(name: "SUPABASE_URL" | "SUPABASE_PUBLISHABLE_KEY" | "SUPABASE_SECRET_KEY"): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing setting ${name}: add it to .env`);
  return value;
}
