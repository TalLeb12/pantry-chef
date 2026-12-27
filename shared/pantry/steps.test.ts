// Expected values come from docs/framing.md → "Recipe steps" (check 11).
import { describe, expect, it } from "vitest";
import { stepFromStored, totalMinutes } from "./steps";

const step = (minutes: number | null) => ({ text: "Do it.", heat: null, ovenTempC: null, minutes });

describe("total time", () => {
  it("is the sum of the step minutes: 5 + 10 + none → 15", () => {
    expect(totalMinutes([step(5), step(10), step(null)])).toBe(15);
  });

  it("counts 0-minute steps", () => {
    expect(totalMinutes([step(0), step(7)])).toBe(7);
  });

  it("is not shown (null) when no step has minutes", () => {
    expect(totalMinutes([step(null), step(null)])).toBeNull();
  });
});

describe("recipes saved before steps had fields", () => {
  it("a plain-text step becomes { text, heat: null, ovenTempC: null, minutes: null }", () => {
    expect(stepFromStored("Cook the rice.")).toEqual({ text: "Cook the rice.", heat: null, ovenTempC: null, minutes: null });
  });

  it("a step that already has fields is kept as it is", () => {
    const s = { text: "Bake.", heat: null, ovenTempC: 180, minutes: 25 };
    expect(stepFromStored(s)).toEqual(s);
  });
});
