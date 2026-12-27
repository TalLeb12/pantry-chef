import type { Config } from "@netlify/functions";
import { applyCooking, scaleRecipe, type Recipe } from "../../shared/pantry";
import { requireUser } from "../../server/auth";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { toLogEntry, toPantryItem, toRecipe, type LogRow, type PantryRow, type RecipeRow } from "../../server/rows";
import { cookSchema } from "../../server/schemas";

export const config: Config = { path: "/api/cook" };

/** Raised by the cook_recipe database function when any item was removed or changed meanwhile. */
const PANTRY_CHANGED = "PC409";

/** Marks a recipe as cooked: logs it and subtracts its ingredients from the pantry (check 6). */
export default handle(async (req: Request) => {
  const { db } = await requireUser(req);
  if (req.method !== "POST") return methodNotAllowed();
  const input = cookSchema.parse(await readJson(req));

  let recipe: Recipe;
  if ("recipeId" in input) {
    const { data, error } = await db
      .from("saved_recipes")
      .select("*")
      .eq("id", input.recipeId)
      .maybeSingle<RecipeRow>();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Recipe not found");
    recipe = toRecipe(data); // converts old plain-text steps
  } else {
    recipe = input.recipe;
  }
  const cooked = input.servings ? scaleRecipe(recipe, input.servings) : recipe;

  const { data: pantry, error: pantryError } = await db.from("pantry_items").select("*");
  if (pantryError) throw pantryError;
  const result = applyCooking(
    (pantry as PantryRow[]).map((p) => ({ ...p, quantity: Number(p.quantity) })),
    cooked.ingredients,
  );

  // All-or-nothing (docs/framing.md): the new amounts were worked out above in plain code; the
  // database function writes them and the log entry in one transaction. `expected` is each item's
  // amount as read, so a change made meanwhile (another tab) makes the whole cook fail cleanly.
  const read = new Map((pantry as PantryRow[]).map((p) => [p.id, p]));
  const { data: log, error: cookError } = await db
    .rpc("cook_recipe", {
      p_updates: result.updates.map((u) => ({ id: u.id, quantity: u.quantity, expected: Number(read.get(u.id)!.quantity) })),
      p_recipe_title: cooked.title,
      p_servings: cooked.servings,
      p_ingredients: cooked.ingredients,
    })
    .single<LogRow>();
  if (cookError?.code === PANTRY_CHANGED) {
    throw new HttpError(409, "Your pantry changed while cooking. Nothing was saved; please try again.");
  }
  if (cookError) throw cookError;

  const updated = result.updates.map((u) => toPantryItem({ ...read.get(u.id)!, quantity: u.quantity }));

  return json(201, { logEntry: toLogEntry(log), updatedItems: updated, skipped: result.skipped });
});
