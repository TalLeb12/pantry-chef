// docs/framing.md → "Recipe steps": old recipes with plain-text steps still load; step fields are
// validated and stored. Runs as test user A against the hosted project and deletes what it creates.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import recipes from "../../netlify/functions/recipes";
import { call, dbAs, hasSupabase, signIn, tag } from "./helpers";

describe.skipIf(!hasSupabase)("recipe steps", () => {
  let token: string;
  let userId: string;
  const created: string[] = [];

  beforeAll(async () => {
    ({ token, userId } = await signIn("A"));
  });

  afterAll(async () => {
    // Delete everything this file created, old-format row included.
    for (const id of created) await dbAs(token).from("saved_recipes").delete().eq("id", id);
  });

  it("an old recipe whose steps are plain text loads with step fields set to null", async () => {
    // Written straight to the database, the way recipes were stored before this revision.
    const { data, error } = await dbAs(token)
      .from("saved_recipes")
      .insert({
        user_id: userId,
        title: tag(),
        servings: 2,
        ingredients: [{ name: "Rice", quantity: 200, unit: "g" }],
        steps: ["Rinse the rice.", "Cook it."],
      })
      .select("id")
      .single();
    expect(error).toBeNull();
    const id = data!.id as string;
    created.push(id);

    const expected = [
      { text: "Rinse the rice.", heat: null, ovenTempC: null, minutes: null },
      { text: "Cook it.", heat: null, ovenTempC: null, minutes: null },
    ];
    const one = await call(recipes, "GET", `/api/recipes/${id}`, { token, params: { id } });
    expect(one.status).toBe(200);
    expect(one.body.recipe.steps).toEqual(expected);

    const list = await call(recipes, "GET", "/api/recipes", { token });
    expect(list.body.recipes.find((r: { id: string }) => r.id === id).steps).toEqual(expected);
  });

  it("saves and returns step fields as given", async () => {
    const steps = [
      { text: "Simmer the sauce.", heat: "medium", ovenTempC: null, minutes: 10 },
      { text: "Bake.", heat: null, ovenTempC: 180, minutes: 25 },
    ];
    const res = await call(recipes, "POST", "/api/recipes", {
      token,
      body: { title: tag(), servings: 2, ingredients: [{ name: "Egg", quantity: 2, unit: "pcs" }], steps },
    });
    expect(res.status).toBe(201);
    created.push(res.body.recipe.id);
    expect(res.body.recipe.steps).toEqual(steps);
  });

  it("refuses a step that breaks the rules, and saves nothing", async () => {
    const title = tag();
    const res = await call(recipes, "POST", "/api/recipes", {
      token,
      body: {
        title,
        servings: 2,
        ingredients: [{ name: "Egg", quantity: 2, unit: "pcs" }],
        steps: [{ text: "Roast.", heat: "high", ovenTempC: 220, minutes: 20 }],
      },
    });
    expect(res.status).toBe(400);
    const { data } = await dbAs(token).from("saved_recipes").select("id").eq("title", title);
    expect(data).toEqual([]);
  });
});
