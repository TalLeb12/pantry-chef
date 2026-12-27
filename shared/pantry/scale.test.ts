// Expected values come from docs/framing.md → check 5, check 11 / "Recipe steps", and "Servings must be a whole number of at least 1".
import { describe, expect, it } from "vitest";
import { scaleRecipe } from "./scale";

const recipe = {
  title: "Shakshuka",
  servings: 2,
  ingredients: [
    { name: "Egg", quantity: 4, unit: "pcs" as const },
    { name: "Tomato", quantity: 3, unit: "pcs" as const },
    { name: "Tomato paste", quantity: 50, unit: "g" as const },
    { name: "Oil", quantity: 15, unit: "ml" as const },
  ],
  steps: [
    { text: "Soften the onion in oil.", heat: "medium" as const, ovenTempC: null, minutes: 5 },
    { text: "Bake until the whites set.", heat: null, ovenTempC: 190, minutes: 8 },
    { text: "Serve.", heat: null, ovenTempC: null, minutes: null },
  ],
};

describe("scaling (check 5)", () => {
  it("2 → 6 servings multiplies every quantity by 3", () => {
    const scaled = scaleRecipe(recipe, 6);
    expect(scaled.servings).toBe(6);
    expect(scaled.ingredients.map((i) => i.quantity)).toEqual([12, 9, 150, 45]);
    expect(scaled.ingredients.map((i) => i.unit)).toEqual(["pcs", "pcs", "g", "ml"]);
  });

  it("scaling 2 → 6 leaves every step's text, heat, oven temperature and minutes as they were (check 11)", () => {
    const scaled = scaleRecipe(recipe, 6);
    expect(scaled.steps).toEqual([
      { text: "Soften the onion in oil.", heat: "medium", ovenTempC: null, minutes: 5 },
      { text: "Bake until the whites set.", heat: null, ovenTempC: 190, minutes: 8 },
      { text: "Serve.", heat: null, ovenTempC: null, minutes: null },
    ]);
  });

  it("does not change the original recipe", () => {
    scaleRecipe(recipe, 6);
    expect(recipe.ingredients[0]!.quantity).toBe(4);
  });

  it("rejects servings that are not a whole number of at least 1", () => {
    expect(() => scaleRecipe(recipe, 0)).toThrow(RangeError);
    expect(() => scaleRecipe(recipe, -2)).toThrow(RangeError);
    expect(() => scaleRecipe(recipe, 2.5)).toThrow(RangeError);
  });
});
