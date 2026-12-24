import type { Context } from "@netlify/functions";
import { createClient } from "@supabase/supabase-js";

export type Handler = (req: Request, context: Context) => Promise<Response>;

export const hasSupabase = Boolean(
  process.env.SUPABASE_URL &&
    process.env.SUPABASE_PUBLISHABLE_KEY &&
    process.env.TEST_USER_A_EMAIL &&
    process.env.TEST_USER_A_PASSWORD &&
    process.env.TEST_USER_B_EMAIL &&
    process.env.TEST_USER_B_PASSWORD,
);

/** Calls an API function directly, the way Netlify would. */
export async function call(
  handler: Handler,
  method: string,
  path: string,
  opts: { token?: string; body?: unknown; params?: Record<string, string> } = {},
): Promise<{ status: number; body: any }> {
  const headers: Record<string, string> = {};
  if (opts.token) headers.authorization = `Bearer ${opts.token}`;
  if (opts.body !== undefined) headers["content-type"] = "application/json";
  const req = new Request(`http://localhost:8888${path}`, {
    method,
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const res = await handler(req, { params: opts.params ?? {} } as unknown as Context);
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

/** Signs in a test user from .env and returns their access token. */
export async function signIn(which: "A" | "B"): Promise<{ token: string; userId: string }> {
  const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.signInWithPassword({
    email: process.env[`TEST_USER_${which}_EMAIL`]!,
    password: process.env[`TEST_USER_${which}_PASSWORD`]!,
  });
  if (error) throw new Error(`Test user ${which} could not sign in: ${error.message}`);
  return { token: data.session.access_token, userId: data.user.id };
}

/** A database client acting as the given user (or as nobody), straight to Supabase. */
export function dbAs(token?: string) {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : {},
  });
}

export const tag = () => `Isolation test ${Math.random().toString(36).slice(2, 8)}`;
