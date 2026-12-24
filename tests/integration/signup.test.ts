// docs/framing.md → "Accounts and sign-in": signing up with an email that already has an account is refused.
import { describe, expect, it } from "vitest";
import signup from "../../netlify/functions/signup";
import { call, hasSupabase } from "./helpers";

describe.skipIf(!hasSupabase)("sign-up", () => {
  it("refuses an email that already has an account, with a clear message", async () => {
    const username = `t_${Math.random().toString(36).slice(2, 10)}`; // free username, so only the email is the problem
    const res = await call(signup, "POST", "/api/signup", {
      body: { username, email: process.env.TEST_USER_A_EMAIL, password: "some-long-password-1" },
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already exists/);
  });

  it("refuses an invalid username before contacting anyone", async () => {
    const res = await call(signup, "POST", "/api/signup", {
      body: { username: "a!", email: "new-person@example.com", password: "some-long-password-1" },
    });
    expect(res.status).toBe(400);
  });
});
