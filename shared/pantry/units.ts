// Units and conversion. Plain code: no network, no LLM (CLAUDE.md hard rule 3).

export const UNITS = ["pcs", "g", "kg", "lb", "oz", "ml", "l"] as const;
export type Unit = (typeof UNITS)[number];

type Kind = "count" | "mass" | "volume";

// Size of each unit in its kind's base unit (pcs, g, ml).
const UNIT_INFO: Record<Unit, { kind: Kind; base: number }> = {
  pcs: { kind: "count", base: 1 },
  g: { kind: "mass", base: 1 },
  kg: { kind: "mass", base: 1000 },
  lb: { kind: "mass", base: 453.59237 },
  oz: { kind: "mass", base: 28.349523125 },
  ml: { kind: "volume", base: 1 },
  l: { kind: "volume", base: 1000 },
};

export class UnitMismatchError extends Error {
  constructor(
    readonly from: Unit,
    readonly to: Unit,
  ) {
    super(`Can't convert ${from} to ${to}`);
    this.name = "UnitMismatchError";
  }
}

export function isUnit(value: unknown): value is Unit {
  return typeof value === "string" && (UNITS as readonly string[]).includes(value);
}

export function canConvert(from: Unit, to: Unit): boolean {
  return UNIT_INFO[from].kind === UNIT_INFO[to].kind;
}

/** Rounds away floating-point noise (e.g. 299.99999999 → 300). */
export function roundQuantity(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

export function convert(amount: number, from: Unit, to: Unit): number {
  if (!canConvert(from, to)) throw new UnitMismatchError(from, to);
  if (from === to) return amount;
  return roundQuantity((amount * UNIT_INFO[from].base) / UNIT_INFO[to].base);
}
