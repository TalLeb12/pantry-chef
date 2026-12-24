import type { Config, Context } from "@netlify/functions";
import type { SupabaseClient } from "@supabase/supabase-js";
import { displayName, isExpired, mergeIntoExisting, nameKey, todayInIsrael, UnitMismatchError } from "../../shared/pantry";
import { requireUser } from "../../server/auth";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { toPantryItem, type PantryRow } from "../../server/rows";
import { idSchema, pantryAddSchema, pantryEditSchema } from "../../server/schemas";

export const config: Config = { path: ["/api/pantry", "/api/pantry/:id"] };

const UNIQUE_VIOLATION = "23505";

export default handle(async (req: Request, context: Context) => {
  const { user, db } = await requireUser(req);
  const id = context.params?.id;

  if (id === undefined) {
    if (req.method === "GET") return list(db);
    if (req.method === "POST") return add(db, user.id, await readJson(req));
  } else {
    const parsedId = idSchema.safeParse(id);
    if (!parsedId.success) throw new HttpError(404, "Item not found");
    if (req.method === "PATCH") return edit(db, parsedId.data, await readJson(req));
    if (req.method === "DELETE") return remove(db, parsedId.data);
  }
  return methodNotAllowed();
});

async function list(db: SupabaseClient) {
  const { data, error } = await db.from("pantry_items").select("*").order("name");
  if (error) throw error;
  return json(200, { items: (data as PantryRow[]).map(toPantryItem) });
}

/** Adds an item, or adds the amount to the matching item (docs/framing.md → "Adding an item..."). */
async function add(db: SupabaseClient, userId: string, body: unknown) {
  const input = pantryAddSchema.parse(body);
  refuseExpired(input.expiresOn);
  const key = nameKey(input.name);

  // Two tries: if another request inserts the same item between our read and insert, merge into it.
  for (let attempt = 0; attempt < 2; attempt++) {
    const { data: existing, error: readError } = await db
      .from("pantry_items")
      .select("*")
      .eq("name_key", key)
      .maybeSingle<PantryRow>();
    if (readError) throw readError;

    if (existing) {
      let merged;
      try {
        merged = mergeIntoExisting(
          { quantity: Number(existing.quantity), unit: existing.unit, expiresOn: existing.expires_on },
          input,
        );
      } catch (err) {
        if (err instanceof UnitMismatchError) {
          throw new HttpError(
            409,
            `${existing.name} is stored in ${existing.unit}, which can't be converted from ${input.unit}. Add it in a matching unit.`,
          );
        }
        throw err;
      }
      const { data, error } = await db
        .from("pantry_items")
        .update({ quantity: merged.quantity, expires_on: merged.expiresOn })
        .eq("id", existing.id)
        .select()
        .single<PantryRow>();
      if (error) throw error;
      return json(200, { item: toPantryItem(data), merged: true });
    }

    const { data, error } = await db
      .from("pantry_items")
      .insert({
        user_id: userId,
        name: displayName(input.name),
        name_key: key,
        quantity: input.quantity,
        unit: input.unit,
        expires_on: input.expiresOn,
      })
      .select()
      .single<PantryRow>();
    if (!error) return json(201, { item: toPantryItem(data), merged: false });
    if (error.code !== UNIQUE_VIOLATION) throw error;
  }
  throw new HttpError(409, "This item was just changed somewhere else. Please try again.");
}

async function edit(db: SupabaseClient, id: string, body: unknown) {
  const input = pantryEditSchema.parse(body);
  if (input.expiresOn !== undefined) refuseExpired(input.expiresOn);
  const changes: Record<string, unknown> = {};
  if (input.name !== undefined) {
    changes.name = displayName(input.name);
    changes.name_key = nameKey(input.name);
  }
  if (input.quantity !== undefined) changes.quantity = input.quantity;
  if (input.unit !== undefined) changes.unit = input.unit;
  if (input.expiresOn !== undefined) changes.expires_on = input.expiresOn;

  const { data, error } = await db
    .from("pantry_items")
    .update(changes)
    .eq("id", id)
    .select()
    .maybeSingle<PantryRow>();
  if (error?.code === UNIQUE_VIOLATION) {
    throw new HttpError(409, `You already have ${changes.name} in your pantry. Add to that item instead.`);
  }
  if (error) throw error;
  if (!data) throw new HttpError(404, "Item not found");
  return json(200, { item: toPantryItem(data) });
}

async function remove(db: SupabaseClient, id: string) {
  const { data, error } = await db.from("pantry_items").delete().eq("id", id).select("id");
  if (error) throw error;
  if (data.length === 0) throw new HttpError(404, "Item not found");
  return json(204, null);
}

/** docs/framing.md → "Expired items": no adding, or changing an expiry date, to a date that has passed. */
function refuseExpired(expiresOn: string | null) {
  if (isExpired(expiresOn, todayInIsrael())) {
    throw new HttpError(400, "That expiry date has already passed. Expired items can't be added to the pantry.");
  }
}
