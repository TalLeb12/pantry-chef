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
- **Before any UI work, read docs/design/README.md and match its screens and style guide.** Turn 1's screens as built are in `docs/design/turn1-as-built.md`.
- Each turn is built on its own branch (e.g. `turn-2`). A tests commit may fail there; `main` must always pass. Merge into `main` only when every test passes, and push only when the user says so.
- Out of scope (do not build): live store prices, nutrition advice, allergy guarantees, sharing between users.

## Tools
Chosen by the user on 2026-12-27. Use only these, within these limits.

- **Supabase MCP**: inspect the schema, run read-only queries, read Auth/API logs, run Supabase's security and performance advisors (they flag missing RLS or grants), and search Supabase docs.
  - Access: `https://mcp.supabase.com/mcp?project_ref=fyynzdxkjknvzjjawpro&read_only=true&features=database,debugging,docs`. That means the Pantery project only, **read-only**, and only the database, debugging and docs tools. The user signs in to Supabase themselves when it first connects.
  - Never use it to change the database or settings. Migrations and auth settings still go through the CLI, with a `--dry-run` preview and the user's OK (see Stack).
- **Frontend design skill**: guidance for building UI that is polished and consistent. Access: project files only.
  - `docs/design/README.md` always wins over the skill's own taste: same screens, colours, type, spacing and radius.
- **Not used: Netlify MCP.** Skipped on 2026-12-27: it needs a Netlify token, and Netlify tokens can't be limited, so it would get full access to the user's Netlify account. That's more than this project needs. For deploy problems, ask the user for the deploy or function log lines instead.

## Lessons learned
When I correct you, write the rule implied by the correction here, one line each, with the date.

- 2026-12-24: Every new table's migration needs explicit `grant`s to `authenticated` as well as RLS policies (new Supabase projects grant nothing), and a feature isn't done until a real signed-in request has worked against the hosted project. A green typecheck is not enough.
- 2026-12-24: Don't decide for the user to hide information they'd expect to see (e.g. "check your email" for an email that already has an account). When privacy and a clear message conflict, ask; this user prefers the clear message.
- 2026-12-24: Validate input against real-world sense on the server, in plain code (e.g. no adding items that have already expired), not only in the form.
- 2026-12-24: A change that writes several rows (e.g. cooking) must be all-or-nothing: one database transaction, never a loop of separate writes that can stop halfway.
- 2026-12-24: Commit the tests before the code they test, in separate commits.
- 2026-12-24: Check `.env` values by their shape (URL host, key prefix, no stray spaces) when something fails, without printing them. A pasted dashboard link or a leading space broke sign-in twice today.
- 2026-12-24: To tell that a sign-up email already has an account, check `data.user.identities`: Supabase returns a stand-in user with an empty `identities` list and sends no email.
- 2026-12-24: Engineer docs are part of "done": when setup, running the app or the tests change, update README.md in the same piece of work. The README stayed one line through Turn 1 until the user pointed it out.
