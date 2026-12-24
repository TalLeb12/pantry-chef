// Check 6: cooking subtracts the used quantities and never goes below zero.
import { combineIngredients } from "./ingredients";
import { nameKey } from "./names";
import type { Amount, Ingredient } from "./types";
import { canConvert, convert, roundQuantity } from "./units";

export interface StockedItem extends Amount {
  id: string;
  name: string;
}

export interface CookResult {
  /** New quantity for each pantry item that changed. */
  updates: { id: string; quantity: number }[];
  skipped: { name: string; reason: "not_in_pantry" | "unit_mismatch" }[];
}

export function applyCooking(pantry: readonly StockedItem[], used: readonly Ingredient[]): CookResult {
  const stock = new Map(pantry.map((p) => [nameKey(p.name), p]));
  const result: CookResult = { updates: [], skipped: [] };

  for (const ing of combineIngredients(used)) {
    const item = stock.get(ing.key);
    if (!item) {
      result.skipped.push({ name: ing.name, reason: "not_in_pantry" });
    } else if (!canConvert(ing.unit, item.unit)) {
      result.skipped.push({ name: ing.name, reason: "unit_mismatch" });
    } else {
      const left = roundQuantity(item.quantity - convert(ing.quantity, ing.unit, item.unit));
      result.updates.push({ id: item.id, quantity: Math.max(0, left) });
    }
  }
  return result;
}
