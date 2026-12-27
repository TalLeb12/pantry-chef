// Database rows (snake_case) → API responses (camelCase).
import { stepFromStored, type Unit } from "../shared/pantry";

export interface PantryRow {
  id: string;
  name: string;
  name_key: string;
  quantity: number;
  unit: Unit;
  expires_on: string | null;
  created_at: string;
}

export const toPantryItem = (r: PantryRow) => ({
  id: r.id,
  name: r.name,
  quantity: Number(r.quantity),
  unit: r.unit,
  expiresOn: r.expires_on,
});

export interface RecipeRow {
  id: string;
  title: string;
  servings: number;
  ingredients: { name: string; quantity: number; unit: Unit }[];
  /** Plain strings in recipes saved before step fields existed; objects since. */
  steps: unknown[];
  created_at: string;
}

export const toRecipe = (r: RecipeRow) => ({
  id: r.id,
  title: r.title,
  servings: r.servings,
  ingredients: r.ingredients,
  steps: r.steps.map(stepFromStored),
  createdAt: r.created_at,
});

export interface LogRow {
  id: string;
  recipe_title: string;
  servings: number;
  ingredients: { name: string; quantity: number; unit: Unit }[];
  cooked_at: string;
}

export const toLogEntry = (r: LogRow) => ({
  id: r.id,
  recipeTitle: r.recipe_title,
  servings: r.servings,
  ingredients: r.ingredients,
  cookedAt: r.cooked_at,
});
