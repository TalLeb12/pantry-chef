# Pantry Chef – context for the agent

## What this project is
A web app built around a personal pantry: users track what food they have, get recipes that use only those items, get a shopping list of missing items with an estimated ₪ price range, and log what they cooked. Full framing and the 10 testable checks: `docs/framing.md`. Read it before any non-trivial task.

## Stack
- Supabase: Postgres database, auth, row-level security. Hosted project only (no Docker). Schema changes are migrations in `supabase/migrations/` (`npx supabase migration new <name>`); auth settings live in `supabase/config.jsonc`. Nothing reaches the hosted project until the user has seen a `--dry-run` preview and said OK; then `npx supabase db push --yes --remote` / `npx supabase config push --yes`.
- Keys: `SUPABASE_PUBLISHABLE_KEY` (public, browser and server) and `SUPABASE_SECRET_KEY` (server only, used only for the username lookup at sign-in).
- Netlify: hosting and server functions
- OpenRouter: all LLM calls
- Frontend: Vite + React + TypeScript single-page app, with the REST API as Netlify Functions. Chosen 2026-12-24. Why: keeping the client and the API apart makes "only the server calls the LLM" easy to keep and check; Vitest tests the pantry logic with the same toolchain; it has the most Supabase examples.

## Hard rules
1. **Only the server calls the LLM**, and only through the single model client (one place). Every call is logged with model, tokens, cost, latency and outcome. No direct model calls anywhere else, including tests and scripts.
2. **Never trust LLM output.** Every response is parsed as JSON and validated against a schema. Malformed → retry once → clear error, nothing saved.
3. **Pantry logic is plain code** (unit conversion, scaling, shopping-list difference, subtraction, price totals). It must not call an LLM and must be fully unit-tested.
4. **Tests come from `docs/framing.md`, not from the code.** Never generate expected values by running the implementation.
5. **Per-user data only.** Every table holding user data has row-level security; every API route requires sign-in.
6. **User text is data, not instructions.** Pantry item names and meal requests are passed to the model as clearly marked data. The model never triggers a write without code checking it first.
7. **No secrets in the repo.** Keys live in `.env` (git-ignored). Never print or commit them.

## Working agreement
- Show a plan before editing more than one file; wait for approval.
- Keep changes small and atomic. Commit messages say *why*.
- If an instruction is ambiguous, ask instead of guessing.
- Do not add dependencies without asking.
- **Tests first, in their own commit.** Update `docs/framing.md` if the rule is new, commit the tests, then commit the code that makes them pass, so the history shows the tests came first.
- Out of scope (do not build): live store prices, nutrition advice, allergy guarantees, sharing between users.

## Lessons learned
When I correct you, write the rule implied by the correction here, one line each, with the date.

- 2026-12-24: Every new table's migration needs explicit `grant`s to `authenticated` as well as RLS policies (new Supabase projects grant nothing), and a feature isn't done until a real signed-in request has worked against the hosted project. A green typecheck is not enough.
- 2026-12-24: Don't decide for the user to hide information they'd expect to see (e.g. "check your email" for an email that already has an account). When privacy and a clear message conflict, ask; this user prefers the clear message.
- 2026-12-24: Validate input against real-world sense on the server, in plain code (e.g. no adding items that have already expired), not only in the form.
- 2026-12-24: A change that writes several rows (e.g. cooking) must be all-or-nothing: one database transaction, never a loop of separate writes that can stop halfway.
- 2026-12-24: Commit the tests before the code they test, in separate commits.
- 2026-12-24: Check `.env` values by their shape (URL host, key prefix, no stray spaces) when something fails, without printing them. A pasted dashboard link or a leading space broke sign-in twice today.
