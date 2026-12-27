// Expected values come from docs/framing.md → "Recipe steps" (check 11).
import { describe, expect, it } from "vitest";
import { recipeSchema, stepSchema } from "./schemas";

const base = { text: "Cook.", heat: null, ovenTempC: null, minutes: null };
const ok = (step: object) => stepSchema.safeParse({ ...base, ...step }).success;

describe("recipe step rules (check 11)", () => {
  it("accepts the framing examples", () => {
    expect(ok({ text: "Simmer", heat: "medium", minutes: 10 })).toBe(true);
    expect(ok({ text: "Bake", ovenTempC: 180, minutes: 25 })).toBe(true);
    expect(ok({ text: "Serve" })).toBe(true);
  });

  it("heat is low, medium, high or null", () => {
    for (const heat of ["low", "medium", "high", null]) expect(ok({ heat }), String(heat)).toBe(true);
    expect(ok({ heat: "hot" })).toBe(false);
  });

  it("oven temperature is a whole number of °C from 50 to 300, or null", () => {
    expect(ok({ ovenTempC: 50 })).toBe(true);
    expect(ok({ ovenTempC: 300 })).toBe(true);
    expect(ok({ ovenTempC: 49 })).toBe(false);
    expect(ok({ ovenTempC: 301 })).toBe(false);
    expect(ok({ ovenTempC: 180.5 })).toBe(false);
  });

  it("a step can't have both heat and an oven temperature", () => {
    expect(ok({ heat: "high", ovenTempC: 200 })).toBe(false);
  });

  it("minutes is a whole number from 0 to 600, or null", () => {
    expect(ok({ minutes: 0 })).toBe(true);
    expect(ok({ minutes: 600 })).toBe(true);
    expect(ok({ minutes: -1 })).toBe(false);
    expect(ok({ minutes: 601 })).toBe(false);
    expect(ok({ minutes: 2.5 })).toBe(false);
  });

  it("every field must be present (null when not set)", () => {
    expect(stepSchema.safeParse({ text: "Cook." }).success).toBe(false);
  });

  it("a recipe with a step that breaks the rules is rejected as a whole", () => {
    const recipe = {
      title: "Test",
      servings: 2,
      ingredients: [{ name: "Egg", quantity: 2, unit: "pcs" }],
      steps: [base, { ...base, heat: "high", ovenTempC: 200 }],
    };
    expect(recipeSchema.safeParse(recipe).success).toBe(false);
    expect(recipeSchema.safeParse({ ...recipe, steps: [base] }).success).toBe(true);
  });
});
