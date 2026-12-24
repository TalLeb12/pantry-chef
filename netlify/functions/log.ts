import type { Config } from "@netlify/functions";
import { requireUser } from "../../server/auth";
import { handle, json, methodNotAllowed } from "../../server/http";
import { toLogEntry, type LogRow } from "../../server/rows";

export const config: Config = { path: "/api/log" };

export default handle(async (req: Request) => {
  const { db } = await requireUser(req);
  if (req.method !== "GET") return methodNotAllowed();
  const { data, error } = await db
    .from("cooking_log")
    .select("*")
    .order("cooked_at", { ascending: false })
    .limit(100);
  if (error) throw error;
  return json(200, { entries: (data as LogRow[]).map(toLogEntry) });
});
