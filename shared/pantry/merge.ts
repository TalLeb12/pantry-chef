// Adding an item that is already in the pantry: docs/framing.md → "Adding an item that is already in the pantry".
import type { PantryAmount } from "./types";
import { convert, roundQuantity } from "./units";

function earlierDate(a: string | null, b: string | null): string | null {
  if (a === null) return b;
  if (b === null) return a;
  return a <= b ? a : b; // ISO dates sort as text
}

/** Throws UnitMismatchError when the units can't be converted; the caller then changes nothing. */
export function mergeIntoExisting(existing: PantryAmount, added: PantryAmount): PantryAmount {
  return {
    quantity: roundQuantity(existing.quantity + convert(added.quantity, added.unit, existing.unit)),
    unit: existing.unit,
    expiresOn: earlierDate(existing.expiresOn, added.expiresOn),
  };
}
