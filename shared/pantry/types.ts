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

export interface Recipe {
  title: string;
  servings: number;
  ingredients: Ingredient[];
  steps: string[];
}
