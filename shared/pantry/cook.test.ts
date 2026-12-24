// Expected values come from docs/framing.md → check 6 and "Shopping list, scaling and cooking".
import { describe, expect, it } from "vitest";
import { applyCooking } from "./cook";

const pantry = [
  { id: "egg", name: "Egg", quantity: 12, unit: "pcs" as const },
  { id: "rice", name: "Rice", quantity: 1, unit: "kg" as const },
  { id: "onion", name: "Onion", quantity: 300, unit: "g" as const },
];

describe("cooking (check 6)", () => {
  it("subtracts the used quantities, in the pantry item's unit", () => {
    const result = applyCooking(pantry, [
      { name: "Eggs", quantity: 4, unit: "pcs" },
      { name: "rice", quantity: 250, unit: "g" },
    ]);
    expect(result.updates).toEqual([
      { id: "egg", quantity: 8 },
      { id: "rice", quantity: 0.75 },
    ]);
    expect(result.skipped).toEqual([]);
  });

  it("never goes below zero; the item stays with 0", () => {
    const result = applyCooking(pantry, [{ name: "Egg", quantity: 20, unit: "pcs" }]);
    expect(result.updates).toEqual([{ id: "egg", quantity: 0 }]);
  });

  it("skips and reports ingredients not in the pantry or with units that don't match", () => {
    const result = applyCooking(pantry, [
      { name: "Milk", quantity: 200, unit: "ml" },
      { name: "Onion", quantity: 1, unit: "pcs" },
    ]);
    expect(result.updates).toEqual([]);
    expect(result.skipped).toEqual([
      { name: "Milk", reason: "not_in_pantry" },
      { name: "Onion", reason: "unit_mismatch" },
    ]);
  });

  it("does not change the pantry it was given", () => {
    applyCooking(pantry, [{ name: "Egg", quantity: 4, unit: "pcs" }]);
    expect(pantry[0]!.quantity).toBe(12);
  });
});
