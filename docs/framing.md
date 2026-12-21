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
3. Every recipe suggested from the pantry uses only pantry items plus a fixed list of basics (salt, oil, water).
4. The shopping list contains only what's missing, with units converted (recipe needs 500 g, pantry has 200 g, list shows 300 g).
5. Scaling a recipe from 2 to 6 servings multiplies every quantity by 3.
6. Marking a recipe as cooked subtracts the used quantities from the pantry and never goes below zero.
7. The total price range equals the sum of the item ranges.
8. Every price range is in ₪, has min > 0 and min ≤ max, and is shown to the user labeled as an estimate.
9. A malformed LLM response is retried once, then shown as a clear error, and nothing is saved.
10. Every LLM call is logged with model, tokens and cost.

## Out of scope

- Live store prices and deals
- Nutrition or diet advice
- Allergy guarantees
- Sharing recipes or pantries between users
- The accuracy of price estimates (they are model estimates, not verified prices)

## Spiral plan (first draft)

- **Turn 1:** pantry logic + tests (checks 4–7), database, sign-in, API (checks 1–2). One model for all LLM calls.
- **Turn 2:** split LLM work into separate agents (recipe, price) with JSON checked at each handoff (checks 3, 8, 9, 10).
- **Turn 3:** compare several models through OpenRouter on cost and output quality; revise prompts and this framing from what the runs show.
