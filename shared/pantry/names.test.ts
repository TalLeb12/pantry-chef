// Expected values come from docs/framing.md → "Item names".
import { describe, expect, it } from "vitest";
import { displayName, nameKey } from "./names";

describe("item names", () => {
  it("treats case, extra spaces and plurals as the same item", () => {
    const keys = ["TOMATO", "tomato", " Tomato ", "Tomatoes", "tomatoes"].map(nameKey);
    expect(new Set(keys).size).toBe(1);
  });

  it("shows the first letter capitalized, in singular form", () => {
    expect(displayName("TOMATO")).toBe("Tomato");
    expect(displayName("tomatoes")).toBe("Tomato");
    expect(displayName("olive   OIL")).toBe("Olive oil");
    expect(displayName("cherry tomatoes")).toBe("Cherry tomato");
  });

  it.each([
    ["Berries", "Berry"],
    ["Cherries", "Cherry"],
    ["Tomatoes", "Tomato"],
    ["Potatoes", "Potato"],
    ["Peaches", "Peach"],
    ["Radishes", "Radish"],
    ["Eggs", "Egg"],
    ["Olives", "Olive"],
    ["Cheeses", "Cheese"],
  ])("plural rule: %s → %s", (plural, singular) => {
    expect(displayName(plural)).toBe(singular);
    expect(nameKey(plural)).toBe(nameKey(singular));
  });

  it.each(["Hummus", "Couscous", "Asparagus", "Bass", "Molasses", "Gas", "Pea"])(
    "keeps %s as it is",
    (word) => {
      expect(displayName(word)).toBe(word);
    },
  );

  it.each([
    ["Leaves", "Leaf"],
    ["Loaves", "Loaf"],
    ["Halves", "Half"],
    ["Cookies", "Cookie"],
    ["Pies", "Pie"],
    ["Brownies", "Brownie"],
    ["Veggies", "Veggie"],
    ["Smoothies", "Smoothie"],
    ["Chilies", "Chili"],
    ["Quiches", "Quiche"],
    ["Brioches", "Brioche"],
  ])("fixed exception: %s → %s", (plural, singular) => {
    expect(displayName(plural)).toBe(singular);
    expect(nameKey(plural)).toBe(nameKey(singular));
  });

  it("changes only the last word", () => {
    expect(displayName("Peas pods")).toBe("Peas pod");
  });
});
