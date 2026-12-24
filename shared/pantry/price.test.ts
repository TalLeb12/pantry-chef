// Expected values come from docs/framing.md → checks 7 and 8.
import { describe, expect, it } from "vitest";
import { isValidPriceRange, totalPriceRange } from "./price";

describe("price ranges (check 7)", () => {
  it("the total range is the sum of the item ranges", () => {
    expect(
      totalPriceRange([
        { min: 5, max: 8 },
        { min: 12.5, max: 20 },
        { min: 3.9, max: 4.9 },
      ]),
    ).toEqual({ min: 21.4, max: 32.9 });
  });

  it("adds money without floating-point noise", () => {
    expect(totalPriceRange([{ min: 0.1, max: 0.1 }, { min: 0.2, max: 0.2 }])).toEqual({ min: 0.3, max: 0.3 });
  });

  it("refuses to total an invalid range", () => {
    expect(() => totalPriceRange([{ min: 5, max: 3 }])).toThrow(RangeError);
  });
});

describe("a valid price range (check 8)", () => {
  it("has min > 0 and min ≤ max", () => {
    expect(isValidPriceRange({ min: 5, max: 8 })).toBe(true);
    expect(isValidPriceRange({ min: 5, max: 5 })).toBe(true);
    expect(isValidPriceRange({ min: 0, max: 8 })).toBe(false);
    expect(isValidPriceRange({ min: -1, max: 8 })).toBe(false);
    expect(isValidPriceRange({ min: 9, max: 8 })).toBe(false);
    expect(isValidPriceRange({ min: Number.NaN, max: 8 })).toBe(false);
    expect(isValidPriceRange({ min: 1, max: Number.POSITIVE_INFINITY })).toBe(false);
  });
});
