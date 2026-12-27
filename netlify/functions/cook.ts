import type { Config } from "@netlify/functions";
import { applyCooking, scaleRecipe, type Recipe } from "../../shared/pantry";
import { requireUser } from "../../server/auth";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { toLogEntry, toPantryItem, toRecipe, type LogRow, type PantryRow, type RecipeRow } from "../../server/rows";
import { cookSchema } from "../../server/schemas";

export const config: Config = { path: "/api/cook" };

/** Marks a recipe as cooked: logs it and subtracts its ingredients from the pantry (check 6). */
export default handle(async (req: Request) => {
  const { user, db } = await requireUser(req);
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

  // Not one database transaction: each item is updated on its own. Row-level security
  // still limits every update to this user's own rows.
  const updated: ReturnType<typeof toPantryItem>[] = [];
  for (const u of result.updates) {
    const { data, error } = await db
      .from("pantry_items")
      .update({ quantity: u.quantity })
      .eq("id", u.id)
      .select()
      .single<PantryRow>();
    if (error) throw error;
    updated.push(toPantryItem(data));
  }

  const { data: log, error: logError } = await db
    .from("cooking_log")
    .insert({
      user_id: user.id,
      recipe_title: cooked.title,
      servings: cooked.servings,
      ingredients: cooked.ingredients,
    })
    .select()
    .single<LogRow>();
  if (logError) throw logError;

  return json(201, { logEntry: toLogEntry(log), updatedItems: updated, skipped: result.skipped });
});
