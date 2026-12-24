import type { Config, Context } from "@netlify/functions";
import { requireUser } from "../../server/auth";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { toRecipe, type RecipeRow } from "../../server/rows";
import { idSchema, recipeSchema } from "../../server/schemas";

export const config: Config = { path: ["/api/recipes", "/api/recipes/:id"] };

export default handle(async (req: Request, context: Context) => {
  const { user, db } = await requireUser(req);
  const rawId = context.params?.id;

  if (rawId === undefined) {
    if (req.method === "GET") {
      const { data, error } = await db.from("saved_recipes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return json(200, { recipes: (data as RecipeRow[]).map(toRecipe) });
    }
    if (req.method === "POST") {
      const recipe = recipeSchema.parse(await readJson(req));
      const { data, error } = await db
        .from("saved_recipes")
        .insert({ user_id: user.id, ...recipe })
        .select()
        .single<RecipeRow>();
      if (error) throw error;
      return json(201, { recipe: toRecipe(data) });
    }
    return methodNotAllowed();
  }

  const parsedId = idSchema.safeParse(rawId);
  if (!parsedId.success) throw new HttpError(404, "Recipe not found");
  const id = parsedId.data;

  if (req.method === "GET") {
    const { data, error } = await db.from("saved_recipes").select("*").eq("id", id).maybeSingle<RecipeRow>();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Recipe not found");
    return json(200, { recipe: toRecipe(data) });
  }
  if (req.method === "DELETE") {
    const { data, error } = await db.from("saved_recipes").delete().eq("id", id).select("id");
    if (error) throw error;
    if (data.length === 0) throw new HttpError(404, "Recipe not found");
    return json(204, null);
  }
  return methodNotAllowed();
});
