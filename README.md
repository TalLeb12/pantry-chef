# pantry-chef

Pantry-based recipe app with LLM recipe suggestions and estimated ingredient price ranges. Individual project, Agentic Software Engineering (HIT).

Live: https://pantry-chef-tal.netlify.app

Users keep track of the food they have at home, and (from Turn 2) get recipes that use only those items, a shopping list of what's missing with an estimated ₪ price range, and a log of what they cooked. What the app must do, and the 12 checks that define "done", are in [docs/framing.md](docs/framing.md). The rules for working on the code are in [CLAUDE.md](CLAUDE.md).

**Design:** [docs/design/README.md](docs/design/README.md) holds the Turn 2 user flows, screens, style guide and the JSON contracts between the model agents and our code. Read it before any UI work. [docs/design/turn1-as-built.md](docs/design/turn1-as-built.md) describes the Turn 1 screens as built.

## For the reviewer

- **Live app:** https://pantry-chef-tal.netlify.app
- **Signing up needs email confirmation.** After signing up, open the link in the confirmation email before signing in. If it isn't in your inbox, check spam too.
- **Demo account:** the course lecturer has received a demo account by email. No password is stored in this repository.
- **Email check (check 12, by hand):** sign-up confirmation reached an address outside the Supabase team on 2026-12-29. Password reset is still to be tested.

## Stack

| Part | What | Where |
|---|---|---|
| Frontend | Vite + React + TypeScript single-page app | `src/` |
| API | Netlify Functions, one file per route, all under `/api` | `netlify/functions/`, helpers in `server/` |
| Pantry logic | Plain TypeScript, no network and no LLM: units, name matching, merging, shopping list, scaling, cooking, prices, expiry | `shared/pantry/` |
| Database and sign-in | Supabase (Postgres, Auth, row-level security), hosted project only | `supabase/migrations/`, `supabase/config.jsonc` |
| LLM (Turn 2) | OpenRouter, called only by the server | not built yet |

## Setup

You need **Node.js 24 or newer** (`node --version`) and access to the Supabase project.

> On Windows PowerShell, if `npm` or `npx` fails with "running scripts is disabled on this system", use `npm.cmd` / `npx.cmd` instead. The commands are otherwise the same.

1. **Install the dependencies**

   ```sh
   npm install
   ```

2. **Create `.env`**: copy `.env.example` to `.env` and fill in each value after the `=`, with no quotes and no spaces around it. `.env` is git-ignored: never commit it or paste it anywhere.

   | Setting | Where to get it | Secret? |
   |---|---|---|
   | `SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL (`https://<ref>.supabase.co`, **not** the dashboard link) | no |
   | `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → Publishable key (`sb_publishable_…`) | no |
   | `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → Secret keys (`sb_secret_…`). Server only; used only to look up a username's email at sign-in | **yes** |
   | `TEST_USER_A_EMAIL`, `TEST_USER_A_PASSWORD`, `TEST_USER_B_EMAIL`, `TEST_USER_B_PASSWORD` | Two test users: Supabase → Authentication → Users → Add user → Create new user, with "Auto confirm user" ticked. Made-up emails are fine. Only the tests use these | **yes** |

3. **Connect the Supabase CLI** (once per computer). The login opens a browser, and the link asks for the database password: type it in the terminal, never in a file or chat.

   ```sh
   npx supabase login
   npx supabase link --project-ref <project-ref>
   ```

4. **Database and sign-in settings.** These are already applied to the hosted project. For a new project, or after adding a migration, always preview first:

   ```sh
   npx supabase db push --dry-run --remote   # shows which migrations would run
   npx supabase db push --yes --remote       # applies them
   npx supabase config diff                  # shows sign-in setting changes
   npx supabase config push --yes            # applies them
   ```

   New migrations: `npx supabase migration new <name>`. New Supabase projects don't give signed-in users table access on their own, so every new table needs both row-level security policies **and** explicit `grant`s to `authenticated` (see `supabase/migrations/`).

## Run the app

```sh
npm run dev
```

Open http://localhost:8888. This runs Netlify's local server, which serves the app and the `/api` functions together and loads `.env`. (`npm run dev:web` runs only the frontend on port 5173, without the API.)

## Tests

```sh
npm test                  # everything
npm run test:unit         # pantry logic only: fast, needs no .env
npm run test:integration  # API and database, against the hosted Supabase project
npm run typecheck         # TypeScript errors only
```

- **Unit tests** (`shared/pantry/*.test.ts`, `server/*.test.ts`) cover checks 4–8 and 11 (recipe step heat, oven temperature and minutes) from `docs/framing.md`.
- **Integration tests** (`tests/integration/`) call the API functions directly and sign in as the two test users:
  - check 1: every route except sign-up and sign-in returns 401 without a valid sign-in
  - check 2: user B can't read or change user A's pantry, recipes or log, through the API or directly against the database
  - sign-in, sign-up, expired-item and recipe-step rules (old plain-text recipes still load)
  
  They skip themselves when the Supabase settings or test users are missing from `.env`. They create and delete their own pantry items and recipes; cooking-log entries stay, because the log can't be edited.
- Expected values in tests come from `docs/framing.md`, never from running the code.

## Branches

Each turn is built on its own branch (`turn-2` for Turn 2). Tests are committed before the code they test, so a branch may briefly have failing tests. `main` always passes: a branch is merged only when every test passes. Every push to `main` deploys the live site.

## Deploy

The site is on Netlify and **deploys automatically on every push to `main`**. Build settings are in `netlify.toml`.

- Netlify → Project configuration → Environment variables must hold `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` (secret, scope including Functions). Not the test-user values.
- A changed variable only takes effect after a new deploy (push a commit, or Deploys → Trigger deploy).
- Supabase's `site_url` and `additional_redirect_urls` in `supabase/config.jsonc` must include the live address, or confirm and reset-password emails link to the wrong place.
- Supabase's built-in email service sends only a few emails per hour. It reached an address outside the Supabase team in the 2026-12-29 check (check 12), so no custom SMTP is set up. If those emails stop arriving, set up your own SMTP provider in Supabase → Authentication → Emails.

## Project layout

```
docs/framing.md        problem, user model, the 11 checks, decisions
docs/design/           Turn 2 design (README.md), Turn 1 as built, screens/*.png
CLAUDE.md              rules for working on this code
shared/pantry/         pantry logic + unit tests (no network, no LLM)
server/                API helpers: sign-in check, Supabase clients, input schemas
netlify/functions/     API routes: pantry, recipes, cook, log, signup, login
src/                   frontend (pages/ holds the screens)
supabase/              CLI config, migrations
tests/integration/     tests against the hosted project
```
