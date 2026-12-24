// docs/framing.md → "Expired items". Plain code: no network, no LLM.

/** Today's calendar date (YYYY-MM-DD) in Israel time. */
export function todayInIsrael(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jerusalem" }).format(now);
}

/** True when the expiry date (YYYY-MM-DD) is before today. Expiring today is not expired yet. */
export function isExpired(expiresOn: string | null, today: string): boolean {
  return expiresOn !== null && expiresOn < today;
}
