import { displayName, nameKey } from "./names";
import type { Ingredient } from "./types";
import { canConvert, convert, roundQuantity } from "./units";

/** The basics assumed to be at home (docs/framing.md check 3 and "Shopping list"). */
export const BASICS: readonly string[] = ["salt", "oil", "water"];

export function isBasic(name: string): boolean {
  return BASICS.includes(nameKey(name));
}

/**
 * Adds up the same ingredient listed more than once (in the first line's unit) and
 * normalizes names. Lines with units that can't be converted stay separate.
 */
export function combineIngredients(ingredients: readonly Ingredient[]): (Ingredient & { key: string })[] {
  const out: (Ingredient & { key: string })[] = [];
  for (const ing of ingredients) {
    const key = nameKey(ing.name);
    const same = out.find((o) => o.key === key && canConvert(ing.unit, o.unit));
    if (same) same.quantity = roundQuantity(same.quantity + convert(ing.quantity, ing.unit, same.unit));
    else out.push({ key, name: displayName(ing.name), quantity: ing.quantity, unit: ing.unit });
  }
  return out;
}
