// Checks 7 and 8: price ranges in ₪.

export interface PriceRange {
  min: number;
  max: number;
}

export function isValidPriceRange(r: PriceRange): boolean {
  return Number.isFinite(r.min) && Number.isFinite(r.max) && r.min > 0 && r.min <= r.max;
}

/** Rounds to whole agorot. */
function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/** The total is the sum of the item ranges. Throws RangeError if any range is invalid. */
export function totalPriceRange(ranges: readonly PriceRange[]): PriceRange {
  let min = 0;
  let max = 0;
  for (const r of ranges) {
    if (!isValidPriceRange(r)) throw new RangeError(`Invalid price range: ${r.min}–${r.max}`);
    min += r.min;
    max += r.max;
  }
  return { min: roundMoney(min), max: roundMoney(max) };
}
