// Check 4: the shopping list holds only what's missing, with units converted.
import { combineIngredients, isBasic } from "./ingredients";
import { nameKey } from "./names";
import type { Amount, Ingredient } from "./types";
import { canConvert, convert, roundQuantity, type Unit } from "./units";

export interface ShoppingItem {
  name: string;
  quantity: number;
  unit: Unit;
  /** True when the pantry has this item in a unit that can't be compared (pcs vs g): the full amount is listed. */
  unitMismatch: boolean;
}

export function shoppingList(
  recipeIngredients: readonly Ingredient[],
  pantry: readonly (Amount & { name: string })[],
): ShoppingItem[] {
  const stock = new Map(pantry.map((p) => [nameKey(p.name), p]));
  const list: ShoppingItem[] = [];

  for (const ing of combineIngredients(recipeIngredients)) {
    if (isBasic(ing.key)) continue;
    const have = stock.get(ing.key);
    const base = { name: ing.name, unit: ing.unit };
    if (!have) {
      list.push({ ...base, quantity: ing.quantity, unitMismatch: false });
    } else if (!canConvert(have.unit, ing.unit)) {
      list.push({ ...base, quantity: ing.quantity, unitMismatch: true });
    } else {
      const missing = roundQuantity(ing.quantity - convert(have.quantity, have.unit, ing.unit));
      if (missing > 0) list.push({ ...base, quantity: missing, unitMismatch: false });
    }
  }
  return list;
}
