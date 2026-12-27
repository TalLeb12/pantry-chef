// docs/framing.md → "Recipe steps". Plain code: no network, no LLM.
import { HEATS, type Heat, type RecipeStep } from "./types";

/** Total time shown for a recipe: the sum of step minutes (missing = 0), or null when no step has minutes. */
export function totalMinutes(steps: readonly RecipeStep[]): number | null {
  if (!steps.some((s) => s.minutes !== null)) return null;
  return steps.reduce((sum, s) => sum + (s.minutes ?? 0), 0);
}

/**
 * A step as read from the database. Recipes saved before step fields existed stored plain
 * strings; those become { text, heat: null, ovenTempC: null, minutes: null }.
 */
export function stepFromStored(stored: unknown): RecipeStep {
  if (typeof stored === "string") return { text: stored, heat: null, ovenTempC: null, minutes: null };
  const s = (stored ?? {}) as Partial<Record<keyof RecipeStep, unknown>>;
  return {
    text: typeof s.text === "string" ? s.text : "",
    heat: HEATS.includes(s.heat as Heat) ? (s.heat as Heat) : null,
    ovenTempC: typeof s.ovenTempC === "number" ? s.ovenTempC : null,
    minutes: typeof s.minutes === "number" ? s.minutes : null,
  };
}
