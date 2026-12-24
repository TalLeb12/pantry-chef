// docs/framing.md → "Accounts and sign-in": sign in with email or username; one message for every wrong guess.
import { describe, expect, it } from "vitest";
import login from "../../netlify/functions/login";
import { call, hasSupabase } from "./helpers";

describe.skipIf(!hasSupabase)("sign-in", () => {
  it("signs in with email and password", async () => {
    const res = await call(login, "POST", "/api/login", {
      body: { identifier: process.env.TEST_USER_A_EMAIL, password: process.env.TEST_USER_A_PASSWORD },
    });
    expect(res.status).toBe(200);
    expect(typeof res.body.session.access_token).toBe("string");
  });

  it("gives the same message for a wrong password, an unknown email and an unknown username", async () => {
    const attempts = [
      { identifier: process.env.TEST_USER_A_EMAIL, password: "definitely-wrong-password" },
      { identifier: "nobody-here-1234@example.com", password: "whatever123" },
      { identifier: "no_such_user_987", password: "whatever123" },
    ];
    const results = await Promise.all(attempts.map((body) => call(login, "POST", "/api/login", { body })));
    for (const r of results) expect(r.status).toBe(401);
    expect(new Set(results.map((r) => r.body.error)).size).toBe(1);
  });
});
