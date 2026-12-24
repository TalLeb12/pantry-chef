// Expected values come from docs/framing.md → check 5 and "Servings must be a whole number of at least 1".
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
  steps: ["Cook."],
};

describe("scaling (check 5)", () => {
  it("2 → 6 servings multiplies every quantity by 3", () => {
    const scaled = scaleRecipe(recipe, 6);
    expect(scaled.servings).toBe(6);
    expect(scaled.ingredients.map((i) => i.quantity)).toEqual([12, 9, 150, 45]);
    expect(scaled.ingredients.map((i) => i.unit)).toEqual(["pcs", "pcs", "g", "ml"]);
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
