import type { SupabaseClient, User } from "@supabase/supabase-js";
import { HttpError } from "./http";
import { userClient } from "./supabase";

/**
 * Every API route except sign-up and sign-in calls this first (check 1).
 * Returns the user and a database client that acts as that user (check 2).
 */
export async function requireUser(req: Request): Promise<{ user: User; db: SupabaseClient }> {
  const match = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  if (!match) throw new HttpError(401, "Please sign in");
  const token = match[1]!;
  const db = userClient(token);
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Please sign in");
  return { user: data.user, db };
}
