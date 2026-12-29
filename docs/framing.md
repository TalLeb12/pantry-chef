# Pantry Chef – Framing Document

Individual project · Agentic Software Engineering (HIT) · Tal Leibovitz, group 62121-1
First draft: 2026-12-21. This framing is revised as the build reveals new things; each revision is committed with its reason.

## Problem statement

People often have food at home but don't know what to cook with it, so ingredients expire and they buy things they already have. They also can't easily tell what a new recipe will cost before they go shopping.

## Who it's for (user model)

Students and young people who cook for themselves on a budget. They have a small, changing pantry, limited time, and care about cost more than about gourmet results. They use the app on a phone or laptop before cooking or before shopping.

## Stakeholders

- **The user** – keeps the pantry up to date and decides what to cook.
- **The LLM provider (via OpenRouter)** – generates recipes and price estimates; not employed by the project, can be slow, unavailable or wrong.
- **Supabase** – hosts the database and sign-in.
- **The lecturer** – approves the scope and grades the trail.

## What the app does

A web app built around a personal pantry. Users sign in and keep track of what they have at home (quantities and expiry dates). They can:

1. Ask for recipes that use only what they have.
2. Ask for a specific meal and get a shopping list of only the missing items, with an estimated price range (min–max in ₪).
3. Mark a recipe as cooked – it is logged and its ingredients are subtracted from the pantry.
4. Save recipes they liked.

## Structure

- Supabase database: pantry, saved recipes, cooking log, LLM call log.
- Sign-in through Supabase, with per-user access rules.
- Own REST API. Only the server calls the LLM; it checks every response and logs tokens and cost.
- Pantry logic (units, scaling, shopping-list difference, subtraction, totals) is plain code, testable without an LLM.

## Definition of done (testable checks)

1. Any API request without sign-in returns 401.
2. User A cannot read or change user B's pantry, recipes or log.
3. Every recipe suggested from the pantry uses only pantry items plus a fixed list of basics (salt, oil, water). A suggested recipe that uses any other item is dropped and never shown; if no recipe is left, the reply counts as malformed (check 9). (Extended 2026-12-27.)
4. The shopping list contains only what's missing, with units converted (recipe needs 500 g, pantry has 200 g, list shows 300 g).
5. Scaling a recipe from 2 to 6 servings multiplies every quantity by 3.
6. Marking a recipe as cooked subtracts the used quantities from the pantry and never goes below zero.
7. The total price range equals the sum of the item ranges.
8. Every price range is in ₪, has min > 0 and min ≤ max, and is shown to the user labeled as an estimate. The price agent returns exactly one range per requested item, matched by name, with none missing and no extras; otherwise the reply counts as malformed (check 9). (Extended 2026-12-27.)
9. A malformed LLM response is retried once, then shown as a clear error, and nothing is saved.
10. Every LLM call is logged with model, tokens and cost.
11. Every step's heat, oven temperature and minutes follow the rules in "Recipe steps"; a model reply that breaks them counts as malformed (check 9); scaling leaves them unchanged. (Added 2026-12-27.)
12. Sign-up confirmation and password-reset emails reach an address outside the Supabase team. Checked by hand, not by an automated test (see "Email delivery"). (Added 2026-12-29.)

## Out of scope

- Live store prices and deals
- Nutrition or diet advice
- Allergy guarantees
- Sharing recipes or pantries between users
- The accuracy of price estimates (they are model estimates, not verified prices)

## Spiral plan (first draft)

- **Turn 1:** pantry logic + tests (checks 4–7), database, sign-in, API (checks 1–2). No LLM calls yet (revised 2026-12-24: the frontend, database and API come first; the model client moves to Turn 2).
- **Turn 2:** split LLM work into separate agents (recipe, price) with JSON checked at each handoff (checks 3, 8, 9, 10).
- **Turn 3:** compare several models through OpenRouter on cost and output quality; revise prompts and this framing from what the runs show.

## Turn 1 decisions (revision 2026-12-24)

Decided with the user before building Turn 1. Tests for these rules come from the examples below.

### Accounts and sign-in
- A user signs up with a **username, email and password** (password at least 8 characters).
- A username is 3–20 characters: letters, digits and `_`. Usernames are unique ignoring case ("Tal" and "tal" are the same username).
- A user signs in with **either their email or their username**, plus their password. A wrong username, wrong email and wrong password all give the same message, so nobody can find out which accounts exist.
- New users confirm their email before their first sign-in.
- Signing up with an email that already has an account is refused with "An account with this email already exists", and nothing is sent (revised 2026-12-24 at the user's request: a clear answer is worth more here than hiding which emails are registered).
- **Forgot password:** the user enters their email and gets a link by email that opens a "set new password" page. The page says "if an account exists, we sent a link", whether or not the email is registered.
- Sign-up and sign-in are the only API routes that work without signing in. Every other route returns 401 without it (check 1).

### Item names
- Names are matched ignoring case, extra spaces and plurals: "TOMATO", "tomato", " Tomato ", "Tomatoes" and "tomatoes" are all the same item.
- An item is shown with its first letter capitalized and in singular form: "Tomato", "Olive oil", "Cherry tomato".
- Plural rules (only the last word changes):
  - `-ies` → `-y`: "Berries" → "Berry", "Cherries" → "Cherry"
  - `-oes` → `-o`: "Tomatoes" → "Tomato", "Potatoes" → "Potato"
  - `-ches`, `-shes`, `-sses`, `-xes` → drop `-es`: "Peaches" → "Peach", "Radishes" → "Radish"
  - otherwise a final `-s` is dropped: "Eggs" → "Egg", "Olives" → "Olive", "Cheeses" → "Cheese"
  - a final `-ss`, `-us` or `-is` is kept: "Hummus", "Couscous", "Asparagus", "Bass" stay as they are
  - fixed exceptions: "Leaves" → "Leaf", "Loaves" → "Loaf", "Halves" → "Half", "Cookies" → "Cookie", "Pies" → "Pie", "Brownies" → "Brownie", "Veggies" → "Veggie", "Smoothies" → "Smoothie", "Chilies" → "Chili", "Quiches" → "Quiche", "Brioches" → "Brioche"; "Molasses" stays "Molasses"
  - words of 3 letters or fewer never change ("Gas", "Pea" is already singular)

### Adding an item that is already in the pantry
- Adding an item whose name matches one already in the pantry **adds the amount to the existing item** instead of making a second one: 6 Eggs + "eggs" 6 pcs = 12 Eggs.
- The amount added is converted to the existing item's unit first: Rice 500 g + "rice" 1 kg = Rice 1500 g.
- If the units can't be converted (pieces vs weight), the add is refused with a clear message and nothing changes.
- The merged item keeps the **earlier** expiry date. If only one of the two has an expiry date, that one is kept.

### Expired items (revision 2026-12-24)
- An item can't be added, and an item's expiry date can't be changed, to a date that has already passed. The request is refused with a clear message and nothing changes.
- "Already passed" means before today in Israel time (Asia/Jerusalem). An item that expires **today** can still be added. Example, with today = 2026-12-24: expiry 2026-12-23 is refused, 2026-12-24 and 2026-12-25 are accepted.
- An item with no expiry date can always be added.
- Items already in the pantry that expire later stay there and are shown as expired; editing their amount or name still works.

### Units
- Counted items (eggs, vegetables, fruit): **pcs**.
- Weighed items (rice, pasta, sauces): **g, kg, lb, oz**, all convertible: 1 kg = 1000 g, 1 lb = 453.59237 g, 1 oz = 28.349523125 g.
- Liquids may also use **ml, l**: 1 l = 1000 ml.
- Pieces, weight and volume can't be converted into each other.
- An item is shown in the unit it was entered in. Amounts are converted only when two amounts are compared, added or subtracted.

### Shopping list, scaling and cooking
- The basics (salt, oil, water) are assumed to be at home and never appear on a shopping list.
- A shopping-list amount is shown in the recipe's unit.
- If a recipe and the pantry use units that can't be converted (recipe needs 2 pcs onion, pantry has 300 g onion), the full recipe amount goes on the list, marked as a unit mismatch.
- Cooking subtracts each ingredient from the matching pantry item in the pantry item's unit. An item that reaches 0 stays in the pantry with 0. Ingredients that are not in the pantry, or whose units don't match, are skipped and reported.
- Servings must be a whole number of at least 1.

### Language
- The app is in English only for now.

## Recipe steps (revision 2026-12-27)

Recipes need temperatures and times, so a step is no longer plain text. Check 11 tests these rules.

- Each step is `{ text, heat, ovenTempC, minutes }`.
- `heat` is `"low"`, `"medium"`, `"high"` or `null` (stovetop heat).
- `ovenTempC` is a whole number of °C from 50 to 300, or `null`. Celsius only.
- A step can't have both `heat` and `ovenTempC`.
- `minutes` is a whole number from 0 to 600, or `null`.
- The recipe's total time shown is the sum of the step minutes. A step with no minutes counts as 0. If no step has minutes, no total time is shown.
- Scaling servings never changes temperatures or times, only amounts.
- Recipes saved before this revision, whose steps are plain text, still load: each old step becomes `{ text, heat: null, ovenTempC: null, minutes: null }`.

Examples:
- Valid: `{ text: "Simmer", heat: "medium", ovenTempC: null, minutes: 10 }`, `{ text: "Bake", heat: null, ovenTempC: 180, minutes: 25 }`, `{ text: "Serve", heat: null, ovenTempC: null, minutes: null }`. The edges 50 °C, 300 °C, 0 minutes and 600 minutes are valid.
- Invalid: `heat: "hot"`; `ovenTempC` of 49, 301 or 180.5; `minutes` of -1, 601 or 2.5; a step with `heat: "high"` and `ovenTempC: 200`.
- Total time: steps with 5, 10 and `null` minutes → 15 minutes. Steps that all have `null` minutes → no total.
- Scaling a recipe from 2 to 6 servings multiplies every amount by 3 and leaves every step's `text`, `heat`, `ovenTempC` and `minutes` exactly as they were.

## Agent replies (revision 2026-12-27)

Two rules for checking the model agents' replies, accepted by the user from the Turn 2 design (`docs/design/README.md`, "JSON contracts"). Checks 3 and 8 now include them. Tests and code come when the agents are built.

- **Recipe agent, suggestions from the pantry (check 3):** our code checks every ingredient of every suggested recipe against the pantry plus the basics, with the same name rules as the pantry (case, spaces and plurals ignored). A recipe that uses any other item is dropped and never shown. The other recipes are still shown. If no recipe is left, the whole reply counts as malformed: retry once, then a clear error (check 9).
  - Example: pantry = Egg, Tomato, Onion. The reply suggests "Shakshuka" (Eggs, Tomatoes, Oil, Salt) and "Pancakes" (Egg, Flour, Milk). Shakshuka is shown; Pancakes is dropped.
  - Example: the reply suggests only "Pancakes". Nothing is left, so the reply is malformed.
- **Price agent (check 8):** the reply has exactly one price range per requested item, matched by name with the same name rules. A reply with a missing item, an extra item or the same item twice counts as malformed (check 9).
  - Example: requested Lasagna sheet, Onion. A reply with only Onion is malformed. A reply with Lasagna sheet, Onion and Cheese is malformed. A reply with "lasagna sheets" and "Onions" matches.

## Cooking is all-or-nothing (revision 2026-12-27)

CLAUDE.md requires writes to several rows to happen together. Marking a recipe as cooked changes several pantry items and adds a log entry, so:

- Subtracting the ingredients and writing the log entry happen in **one database transaction**: either all of it is saved, or none of it is.
- If any pantry item can't be updated, **nothing changes**: every pantry item keeps its amount, no log entry is added, and the user sees "Your pantry changed while cooking. Nothing was saved; please try again." That covers an item that was removed, one whose amount changed after the pantry was read (for example, cooking in two tabs at once), and one that isn't the user's own.
- What to subtract is still worked out in plain code (`applyCooking`, check 6). The database only writes the results.
- Example: the pantry has Egg 5 pcs and Tomato 3 pcs. A cook should make them Egg 4 and Tomato 2, but Tomato changed in the meantime. Afterwards Egg is still 5, Tomato is unchanged, and the log has no entry for that cook.

## Email delivery (revision 2026-12-29)

Supabase's built-in email service is documented as sending only to members of the project's Supabase team. A reviewer, such as the course lecturer, isn't on the team, so check 12 confirms that the emails reach outside it.

- **The check:** sign up with an address that isn't on the Supabase team, receive the confirmation email (look in spam too), confirm, and sign in. Then use "Forgot password?" with that address, receive the reset email, set a new password, and sign in with it.
- **Checked by hand.** An automated test can't open a real inbox, so the result is recorded here and in the README.
- **Result:**
  - Sign-up confirmation **passed on 2026-12-29**, with an address outside the team: the email arrived, and sign-in worked after confirming. No custom email (SMTP) setup was needed.
  - Password reset: **not tested yet**.
