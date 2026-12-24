// Expected values come from docs/framing.md → "Expired items".
import { describe, expect, it } from "vitest";
import { isExpired, todayInIsrael } from "./expiry";

describe("expired items", () => {
  const today = "2026-12-24";

  it("a date before today is expired", () => {
    expect(isExpired("2026-12-23", today)).toBe(true);
  });

  it("an item that expires today is not expired yet", () => {
    expect(isExpired("2026-12-24", today)).toBe(false);
  });

  it("a later date is not expired", () => {
    expect(isExpired("2026-12-25", today)).toBe(false);
  });

  it("no expiry date is never expired", () => {
    expect(isExpired(null, today)).toBe(false);
  });

  it("'today' is the calendar date in Israel time", () => {
    // 23:30 UTC on Dec 24 is already Dec 25 in Israel (UTC+2).
    expect(todayInIsrael(new Date("2026-12-24T23:30:00Z"))).toBe("2026-12-25");
    // 21:00 UTC on Dec 24 is still Dec 24 in Israel.
    expect(todayInIsrael(new Date("2026-12-24T21:00:00Z"))).toBe("2026-12-24");
  });
});
