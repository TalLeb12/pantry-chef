// Check 2 (docs/framing.md): user A cannot read or change user B's pantry, recipes or log.
// Runs against the real Supabase project as the two test users in .env.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import cook from "../../netlify/functions/cook";
import log from "../../netlify/functions/log";
import pantry from "../../netlify/functions/pantry";
import recipes from "../../netlify/functions/recipes";
import { call, dbAs, hasSupabase, signIn, tag } from "./helpers";

describe.skipIf(!hasSupabase)("check 2: users only reach their own data", () => {
  let a: { token: string; userId: string };
  let b: { token: string; userId: string };
  const name = tag();
  let aItemId: string;
  let aRecipeId: string;
  let aLogId: string;
  const cleanup: (() => Promise<unknown>)[] = [];

  beforeAll(async () => {
    a = await signIn("A");
    b = await signIn("B");
    expect(a.userId).not.toBe(b.userId);

    const item = await call(pantry, "POST", "/api/pantry", {
      token: a.token,
      body: { name, quantity: 5, unit: "pcs", expiresOn: null },
    });
    expect(item.status).toBe(201);
    aItemId = item.body.item.id;
    cleanup.push(() => call(pantry, "DELETE", `/api/pantry/${aItemId}`, { token: a.token, params: { id: aItemId } }));

    const recipe = await call(recipes, "POST", "/api/recipes", {
      token: a.token,
      body: { title: name, servings: 2, ingredients: [{ name, quantity: 1, unit: "pcs" }], steps: [{ text: "Test.", heat: null, ovenTempC: null, minutes: null }] },
    });
    expect(recipe.status).toBe(201);
    aRecipeId = recipe.body.recipe.id;
    cleanup.push(() => call(recipes, "DELETE", `/api/recipes/${aRecipeId}`, { token: a.token, params: { id: aRecipeId } }));

    const cooked = await call(cook, "POST", "/api/cook", { token: a.token, body: { recipeId: aRecipeId } });
    expect(cooked.status).toBe(201);
    aLogId = cooked.body.logEntry.id;
  });

  afterAll(async () => {
    for (const fn of cleanup.reverse()) await fn();
  });

  describe("pantry", () => {
    it("B's list does not include A's item", async () => {
      const res = await call(pantry, "GET", "/api/pantry", { token: b.token });
      expect(res.status).toBe(200);
      expect(res.body.items.map((i: { id: string }) => i.id)).not.toContain(aItemId);
    });

    it("B cannot edit A's item", async () => {
      const res = await call(pantry, "PATCH", `/api/pantry/${aItemId}`, {
        token: b.token,
        params: { id: aItemId },
        body: { quantity: 999 },
      });
      expect(res.status).toBe(404);
    });

    it("B cannot delete A's item", async () => {
      const res = await call(pantry, "DELETE", `/api/pantry/${aItemId}`, { token: b.token, params: { id: aItemId } });
      expect(res.status).toBe(404);
    });

    it("A's item is unchanged after B's attempts (A cooked 1 of 5)", async () => {
      const res = await call(pantry, "GET", "/api/pantry", { token: a.token });
      const item = res.body.items.find((i: { id: string }) => i.id === aItemId);
      expect(item).toMatchObject({ quantity: 4, unit: "pcs" });
    });

    it("B adding the same name makes B's own item instead of merging into A's", async () => {
      const res = await call(pantry, "POST", "/api/pantry", {
        token: b.token,
        body: { name, quantity: 1, unit: "pcs" },
      });
      expect(res.status).toBe(201);
      expect(res.body.merged).toBe(false);
      expect(res.body.item.id).not.toBe(aItemId);
      const bId = res.body.item.id as string;
      cleanup.push(() => call(pantry, "DELETE", `/api/pantry/${bId}`, { token: b.token, params: { id: bId } }));
    });
  });

  describe("saved recipes", () => {
    it("B's list does not include A's recipe", async () => {
      const res = await call(recipes, "GET", "/api/recipes", { token: b.token });
      expect(res.status).toBe(200);
      expect(res.body.recipes.map((r: { id: string }) => r.id)).not.toContain(aRecipeId);
    });

    it("B cannot open, delete or cook A's recipe", async () => {
      const params = { id: aRecipeId };
      expect((await call(recipes, "GET", `/api/recipes/${aRecipeId}`, { token: b.token, params })).status).toBe(404);
      expect((await call(recipes, "DELETE", `/api/recipes/${aRecipeId}`, { token: b.token, params })).status).toBe(404);
      expect((await call(cook, "POST", "/api/cook", { token: b.token, body: { recipeId: aRecipeId } })).status).toBe(404);
    });
  });

  describe("cooking log", () => {
    it("B's log does not include A's entry", async () => {
      const res = await call(log, "GET", "/api/log", { token: b.token });
      expect(res.status).toBe(200);
      expect(res.body.entries.map((e: { id: string }) => e.id)).not.toContain(aLogId);
    });

    it("A's log does include it", async () => {
      const res = await call(log, "GET", "/api/log", { token: a.token });
      expect(res.body.entries.map((e: { id: string }) => e.id)).toContain(aLogId);
    });
  });

  describe("the database itself (row-level security, bypassing the API)", () => {
    it("B reading A's rows directly gets nothing", async () => {
      const db = dbAs(b.token);
      for (const [table, id] of [
        ["pantry_items", aItemId],
        ["saved_recipes", aRecipeId],
        ["cooking_log", aLogId],
      ] as const) {
        const { data, error } = await db.from(table).select("id").eq("id", id);
        expect(error, table).toBeNull();
        expect(data, table).toEqual([]);
      }
    });

    it("B cannot write a row into A's pantry", async () => {
      const { error } = await dbAs(b.token)
        .from("pantry_items")
        .insert({ user_id: a.userId, name: "Sneaky", name_key: "sneaky", quantity: 1, unit: "pcs" });
      expect(error).not.toBeNull();
    });

    it("B cannot change A's rows directly", async () => {
      const { data } = await dbAs(b.token).from("pantry_items").update({ quantity: 0 }).eq("id", aItemId).select();
      expect(data ?? []).toEqual([]);
    });

    it("someone not signed in cannot read any table", async () => {
      for (const table of ["profiles", "pantry_items", "saved_recipes", "cooking_log"]) {
        const { data, error } = await dbAs().from(table).select("*").limit(1);
        expect(error !== null || (data ?? []).length === 0, table).toBe(true);
      }
    });
  });
});
