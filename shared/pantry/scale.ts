// Check 5: scaling multiplies every quantity by new servings / old servings.
import type { Recipe } from "./types";
import { roundQuantity } from "./units";

export function assertServings(servings: number): void {
  if (!Number.isInteger(servings) || servings < 1) {
    throw new RangeError("Servings must be a whole number of at least 1");
  }
}

export function scaleRecipe(recipe: Recipe, servings: number): Recipe {
  assertServings(recipe.servings);
  assertServings(servings);
  const factor = servings / recipe.servings;
  return {
    ...recipe,
    servings,
    ingredients: recipe.ingredients.map((i) => ({ ...i, quantity: roundQuantity(i.quantity * factor) })),
    // Check 11: temperatures and times never change with servings; only amounts do.
    steps: recipe.steps.map((s) => ({ ...s })),
  };
}
