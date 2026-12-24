// Expected values come from docs/framing.md → "Adding an item that is already in the pantry".
import { describe, expect, it } from "vitest";
import { mergeIntoExisting } from "./merge";
import { UnitMismatchError } from "./units";

describe("adding an item that is already in the pantry", () => {
  it("adds the amount: 6 Eggs + 6 pcs = 12 Eggs", () => {
    const merged = mergeIntoExisting(
      { quantity: 6, unit: "pcs", expiresOn: null },
      { quantity: 6, unit: "pcs", expiresOn: null },
    );
    expect(merged.quantity).toBe(12);
    expect(merged.unit).toBe("pcs");
  });

  it("converts to the existing unit: Rice 500 g + 1 kg = 1500 g", () => {
    const merged = mergeIntoExisting(
      { quantity: 500, unit: "g", expiresOn: null },
      { quantity: 1, unit: "kg", expiresOn: null },
    );
    expect(merged).toEqual({ quantity: 1500, unit: "g", expiresOn: null });
  });

  it("refuses units that can't be converted", () => {
    expect(() =>
      mergeIntoExisting(
        { quantity: 6, unit: "pcs", expiresOn: null },
        { quantity: 100, unit: "g", expiresOn: null },
      ),
    ).toThrow(UnitMismatchError);
  });

  it("keeps the earlier expiry date", () => {
    const later = "2027-01-20";
    const earlier = "2027-01-05";
    const a = mergeIntoExisting(
      { quantity: 1, unit: "pcs", expiresOn: later },
      { quantity: 1, unit: "pcs", expiresOn: earlier },
    );
    const b = mergeIntoExisting(
      { quantity: 1, unit: "pcs", expiresOn: earlier },
      { quantity: 1, unit: "pcs", expiresOn: later },
    );
    expect(a.expiresOn).toBe(earlier);
    expect(b.expiresOn).toBe(earlier);
  });

  it("keeps the only expiry date when one is missing", () => {
    const d = "2027-02-01";
    expect(
      mergeIntoExisting({ quantity: 1, unit: "pcs", expiresOn: null }, { quantity: 1, unit: "pcs", expiresOn: d })
        .expiresOn,
    ).toBe(d);
    expect(
      mergeIntoExisting({ quantity: 1, unit: "pcs", expiresOn: d }, { quantity: 1, unit: "pcs", expiresOn: null })
        .expiresOn,
    ).toBe(d);
  });
});
