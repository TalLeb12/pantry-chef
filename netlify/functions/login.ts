import type { Config } from "@netlify/functions";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { loginSchema, usernameSchema } from "../../server/schemas";
import { publicClient, usernameLookupClient } from "../../server/supabase";

// Public route (server/routes.ts): works without signing in.
export const config: Config = { path: "/api/login" };

// The same message for a wrong username, wrong email or wrong password (docs/framing.md).
const WRONG = "Wrong email/username or password";

/** Sign in with email OR username, plus password. */
export default handle(async (req: Request) => {
  if (req.method !== "POST") return methodNotAllowed();
  const { identifier, password } = loginSchema.parse(await readJson(req));

  let email: string;
  if (identifier.includes("@")) {
    email = identifier.toLowerCase();
  } else {
    const username = usernameSchema.safeParse(identifier);
    if (!username.success) throw new HttpError(401, WRONG);
    const { data, error } = await usernameLookupClient().rpc("email_for_username", { p_username: username.data });
    if (error) throw error;
    if (typeof data !== "string") throw new HttpError(401, WRONG);
    email = data;
  }

  const { data, error } = await publicClient().auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed") {
      throw new HttpError(403, "Please confirm your email first: check your inbox for the link.");
    }
    if (error.status === 400 || error.code === "invalid_credentials") throw new HttpError(401, WRONG);
    throw new HttpError(503, "Sign-in is unavailable right now. Please try again in a minute.");
  }
  // The browser stores these with supabase-js, which also refreshes them.
  return json(200, {
    session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
  });
});
