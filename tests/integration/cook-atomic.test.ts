// docs/framing.md → "Cooking is all-or-nothing": a cook that fails partway leaves the pantry and the log
// unchanged. Calls the cook_recipe database function as test user A, the way /api/cook does, and deletes
// the pantry items it creates. (Log entries can't be deleted, by design; failed cooks add none.)
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dbAs, hasSupabase, signIn, tag } from "./helpers";

// The error cook_recipe raises when any item can't be updated; /api/cook turns it into the framing message.
const PANTRY_CHANGED = "PC409";

describe.skipIf(!hasSupabase)("cooking is all-or-nothing", () => {
  let a: { token: string; userId: string };
  let b: { token: string; userId: string };
  const toDelete: { token: string; id: string }[] = [];

  beforeAll(async () => {
    a = await signIn("A");
    b = await signIn("B");
  });

  afterAll(async () => {
    for (const { token, id } of toDelete) await dbAs(token).from("pantry_items").delete().eq("id", id);
  });

  async function addItem(who: { token: string; userId: string }, quantity: number) {
    const name = tag();
    const { data, error } = await dbAs(who.token)
      .from("pantry_items")
      .insert({ user_id: who.userId, name, name_key: name.toLowerCase(), quantity, unit: "pcs" })
      .select("id")
      .single();
    expect(error).toBeNull();
    toDelete.push({ token: who.token, id: data!.id });
    return data!.id as string;
  }

  const quantityOf = async (token: string, id: string) =>
    Number((await dbAs(token).from("pantry_items").select("quantity").eq("id", id).single()).data!.quantity);

  const logEntriesTitled = async (title: string) =>
    (await dbAs(a.token).from("cooking_log").select("id").eq("recipe_title", title)).data ?? [];

  function cook(title: string, updates: { id: string; quantity: number; expected: number }[]) {
    return dbAs(a.token).rpc("cook_recipe", {
      p_updates: updates,
      p_recipe_title: title,
      p_servings: 2,
      p_ingredients: [{ name: "Egg", quantity: 1, unit: "pcs" }],
    });
  }

  it("framing example: Egg 5 → 4 succeeds but Tomato changed meanwhile → nothing changes, no log entry", async () => {
    const egg = await addItem(a, 5);
    const tomato = await addItem(a, 3);
    const title = tag();

    const { error } = await cook(title, [
      { id: egg, quantity: 4, expected: 5 },
      { id: tomato, quantity: 2, expected: 99 }, // Tomato's amount isn't what was read: it changed meanwhile
    ]);

    expect(error?.code).toBe(PANTRY_CHANGED);
    expect(await quantityOf(a.token, egg)).toBe(5);
    expect(await quantityOf(a.token, tomato)).toBe(3);
    expect(await logEntriesTitled(title)).toEqual([]);
  });

  it("an item that was removed meanwhile → nothing changes, no log entry", async () => {
    const egg = await addItem(a, 5);
    const gone = await addItem(a, 3);
    await dbAs(a.token).from("pantry_items").delete().eq("id", gone);
    const title = tag();

    const { error } = await cook(title, [
      { id: egg, quantity: 4, expected: 5 },
      { id: gone, quantity: 2, expected: 3 },
    ]);

    expect(error?.code).toBe(PANTRY_CHANGED);
    expect(await quantityOf(a.token, egg)).toBe(5);
    expect(await logEntriesTitled(title)).toEqual([]);
  });

  it("an item that isn't the user's own → nothing changes for either user, no log entry", async () => {
    const egg = await addItem(a, 5);
    const bItem = await addItem(b, 3);
    const title = tag();

    const { error } = await cook(title, [
      { id: egg, quantity: 4, expected: 5 },
      { id: bItem, quantity: 0, expected: 3 },
    ]);

    expect(error?.code).toBe(PANTRY_CHANGED);
    expect(await quantityOf(a.token, egg)).toBe(5);
    expect(await quantityOf(b.token, bItem)).toBe(3);
    expect(await logEntriesTitled(title)).toEqual([]);
  });

  it("when every item can be updated, all amounts change and one log entry is written", async () => {
    const egg = await addItem(a, 5);
    const tomato = await addItem(a, 3);
    const title = tag();

    const { data, error } = await cook(title, [
      { id: egg, quantity: 4, expected: 5 },
      { id: tomato, quantity: 2, expected: 3 },
    ]);

    expect(error).toBeNull();
    expect(data).toMatchObject({ recipe_title: title, servings: 2 });
    expect(await quantityOf(a.token, egg)).toBe(4);
    expect(await quantityOf(a.token, tomato)).toBe(2);
    expect(await logEntriesTitled(title)).toHaveLength(1);
  });
});
