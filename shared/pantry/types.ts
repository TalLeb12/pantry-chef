import type { Unit } from "./units";

export interface Amount {
  quantity: number;
  unit: Unit;
}

export interface Ingredient extends Amount {
  name: string;
}

/** A pantry item as stored: ISO date (YYYY-MM-DD) or null when it has no expiry date. */
export interface PantryAmount extends Amount {
  expiresOn: string | null;
}

export const HEATS = ["low", "medium", "high"] as const;
export type Heat = (typeof HEATS)[number];

/** docs/framing.md → "Recipe steps": stovetop heat or an oven temperature (°C), never both. */
export interface RecipeStep {
  text: string;
  heat: Heat | null;
  ovenTempC: number | null;
  minutes: number | null;
}

export interface Recipe {
  title: string;
  servings: number;
  ingredients: Ingredient[];
  steps: RecipeStep[];
}
