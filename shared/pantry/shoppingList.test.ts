// Expected values come from docs/framing.md → check 4 and "Shopping list, scaling and cooking".
import { describe, expect, it } from "vitest";
import { shoppingList } from "./shoppingList";

describe("shopping list (check 4)", () => {
  it("recipe needs 500 g, pantry has 200 g → list shows 300 g", () => {
    const list = shoppingList(
      [{ name: "Pasta", quantity: 500, unit: "g" }],
      [{ name: "Pasta", quantity: 200, unit: "g" }],
    );
    expect(list).toEqual([{ name: "Pasta", quantity: 300, unit: "g", unitMismatch: false }]);
  });

  it("converts units: needs 500 g, has 0.2 kg → 300 g", () => {
    const list = shoppingList(
      [{ name: "Pasta", quantity: 500, unit: "g" }],
      [{ name: "pasta", quantity: 0.2, unit: "kg" }],
    );
    expect(list).toEqual([{ name: "Pasta", quantity: 300, unit: "g", unitMismatch: false }]);
  });

  it("lists only what is missing", () => {
    const list = shoppingList(
      [
        { name: "Egg", quantity: 4, unit: "pcs" },
        { name: "Rice", quantity: 300, unit: "g" },
        { name: "Tomato", quantity: 2, unit: "pcs" },
      ],
      [
        { name: "Egg", quantity: 12, unit: "pcs" },
        { name: "Rice", quantity: 300, unit: "g" },
      ],
    );
    expect(list).toEqual([{ name: "Tomato", quantity: 2, unit: "pcs", unitMismatch: false }]);
  });

  it("matches names ignoring case and plurals", () => {
    const list = shoppingList(
      [{ name: "tomatoes", quantity: 3, unit: "pcs" }],
      [{ name: "Tomato", quantity: 1, unit: "pcs" }],
    );
    expect(list).toEqual([{ name: "Tomato", quantity: 2, unit: "pcs", unitMismatch: false }]);
  });

  it("never lists the basics (salt, oil, water)", () => {
    const list = shoppingList(
      [
        { name: "Salt", quantity: 5, unit: "g" },
        { name: "Oil", quantity: 30, unit: "ml" },
        { name: "Water", quantity: 1, unit: "l" },
      ],
      [],
    );
    expect(list).toEqual([]);
  });

  it("shows the amount in the recipe's unit", () => {
    const list = shoppingList(
      [{ name: "Flour", quantity: 1, unit: "kg" }],
      [{ name: "Flour", quantity: 250, unit: "g" }],
    );
    expect(list).toEqual([{ name: "Flour", quantity: 0.75, unit: "kg", unitMismatch: false }]);
  });

  it("lists the full amount, marked as a mismatch, when units can't be converted", () => {
    const list = shoppingList(
      [{ name: "Onion", quantity: 2, unit: "pcs" }],
      [{ name: "Onion", quantity: 300, unit: "g" }],
    );
    expect(list).toEqual([{ name: "Onion", quantity: 2, unit: "pcs", unitMismatch: true }]);
  });

  it("adds up the same ingredient listed twice before comparing", () => {
    const list = shoppingList(
      [
        { name: "Flour", quantity: 200, unit: "g" },
        { name: "flour", quantity: 100, unit: "g" },
      ],
      [{ name: "Flour", quantity: 250, unit: "g" }],
    );
    expect(list).toEqual([{ name: "Flour", quantity: 50, unit: "g", unitMismatch: false }]);
  });
});
