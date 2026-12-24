import type { Config } from "@netlify/functions";
import { handle, HttpError, json, methodNotAllowed, readJson } from "../../server/http";
import { signupSchema } from "../../server/schemas";
import { publicClient, usernameLookupClient } from "../../server/supabase";

// Public route (server/routes.ts): works without signing in.
export const config: Config = { path: "/api/signup" };

export default handle(async (req: Request) => {
  if (req.method !== "POST") return methodNotAllowed();
  const input = signupSchema.parse(await readJson(req));

  const { data: taken, error: lookupError } = await usernameLookupClient().rpc("is_username_taken", {
    p_username: input.username,
  });
  if (lookupError) throw lookupError;
  if (taken) throw new HttpError(409, "That username is taken. Try another one.");

  const { error } = await publicClient().auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      data: { username: input.username },
      emailRedirectTo: `${new URL(req.url).origin}/`,
    },
  });
  if (error) {
    // The profile trigger failed: someone took the username a moment ago.
    if (/database error/i.test(error.message)) throw new HttpError(409, "That username is taken. Try another one.");
    throw new HttpError(400, error.message);
  }
  // Same answer whether or not the email was already registered.
  return json(201, { message: "Almost done! Check your email and click the link to confirm your account." });
});
