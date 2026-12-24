// Expected values come from docs/framing.md → "Units".
import { describe, expect, it } from "vitest";
import { canConvert, convert, isUnit, UnitMismatchError } from "./units";

describe("units", () => {
  it("knows the allowed units", () => {
    for (const u of ["pcs", "g", "kg", "lb", "oz", "ml", "l"]) expect(isUnit(u)).toBe(true);
    expect(isUnit("cup")).toBe(false);
    expect(isUnit("G")).toBe(false);
  });

  it("converts weights: 1 kg = 1000 g, 1 lb = 453.59237 g, 1 oz = 28.349523125 g", () => {
    expect(convert(1, "kg", "g")).toBe(1000);
    expect(convert(1, "lb", "g")).toBe(453.59237);
    expect(convert(1, "oz", "g")).toBe(28.349523125);
    expect(convert(500, "g", "kg")).toBe(0.5);
    expect(convert(2, "lb", "kg")).toBeCloseTo(0.90718474, 6);
  });

  it("converts liquids: 1 l = 1000 ml", () => {
    expect(convert(1, "l", "ml")).toBe(1000);
    expect(convert(250, "ml", "l")).toBe(0.25);
  });

  it("keeps pieces as pieces", () => {
    expect(convert(12, "pcs", "pcs")).toBe(12);
  });

  it("refuses to convert between pieces, weight and volume", () => {
    expect(canConvert("pcs", "g")).toBe(false);
    expect(canConvert("g", "ml")).toBe(false);
    expect(canConvert("lb", "kg")).toBe(true);
    expect(() => convert(100, "g", "pcs")).toThrow(UnitMismatchError);
    expect(() => convert(1, "l", "kg")).toThrow(UnitMismatchError);
  });
});
