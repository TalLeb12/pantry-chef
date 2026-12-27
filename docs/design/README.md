# Pantry Chef: Turn 2 design

This is the design for Turn 2. Read it before any UI work and match its screens and style guide. The screens are in [`screens/`](screens/). The rules behind them, and the checks, are in [`../framing.md`](../framing.md). Turn 1's screens are described in [`turn1-as-built.md`](turn1-as-built.md).

## User flows

### (a) Pantry → "What can I make?" → recipe → "I cooked this"

1. On **Pantry** (Turn 1), the user keeps their items up to date.
2. On the **Cook** tab (screen 1), they choose servings and tap **Suggest recipes**. While the model works they see the waiting state (screen 4). The server asks the recipe agent, checks the reply, and shows up to 3 recipes that use only the pantry plus salt, oil and water.
3. Tapping a recipe opens **Recipe** (screen 2). The user can change servings with − and +; only the amounts change.
4. **I cooked this** subtracts the amounts from the pantry and logs the meal. The confirmation shows the new amounts, plus anything that wasn't taken from the pantry (screen 4). **Save recipe** keeps it under saved recipes.
5. If the model's reply is unusable twice, the user sees the error state (screen 4) and nothing is saved.

### (b) Plan a meal → shopping list with price ranges

1. On the **Shop** tab (screen 3), the user types a meal ("Lasagna") and servings, then taps **Make shopping list**.
2. The server asks the recipe agent for that meal. Our code works out what's missing from the pantry (`shoppingList()`), asks the price agent for a ₪ range per missing item, then checks and totals the ranges.
3. The list shows only the missing items, in the recipe's units. Each has a price range, the total is the sum of the ranges, and everything is labelled as an estimate.

## Screens

Every Turn 2 screen has the same header ("Pantry Chef" on the left, username on the right) and three tabs: **Pantry**, **Cook**, **Shop**. The active tab is filled green, the others are white with a border.

### 1. What can I make? — [`1-what-can-i-make.png`](screens/1-what-can-i-make.png)

- **Purpose:** suggest recipes that use only what the user has.
- **Shows:**
  - a one-line explanation ("…only what's in your pantry, plus salt, oil and water")
  - a **Servings** picker and a **Suggest recipes** button
  - an amber hint when an item expires soon ("Uses Spinach first: it expires tomorrow.")
  - up to 3 recipe cards, each with the title, total time (sum of step minutes), the main ingredients joined by " · ", and badges: green **Only your pantry**, plus amber **Uses expiring items** where it applies
  - a footer: "Suggestions come from an AI model and are checked against your pantry before they're shown."
- **Checks:**
  - **3:** only pantry items plus basics; "Only your pantry" is shown only after our code checked it
  - **9:** an unusable reply leads to the error state, not a broken card
  - **11:** the card's time is the sum of step minutes; no time is shown if no step has minutes

### 2. Recipe detail — [`2-recipe-detail.png`](screens/2-recipe-detail.png)

- **Purpose:** show one recipe, scale it, and mark it cooked or save it.
- **Shows:**
  - a back arrow and "Recipe"
  - the title, with "25 min · oven-safe pan · uses only your pantry" under it (see the open question below about "oven-safe pan")
  - a **Servings** stepper (− 2 +)
  - **Ingredients:** name, amount needed (in the recipe's unit), and on the right what the pantry has ("have 12"); the basics are on one line marked "basics"
  - **Steps**, numbered, with step chips (below)
  - a bottom bar with **Save recipe** (outline button) and **I cooked this** (filled button)
- **Step chips.** On their own line under each step's text, a row of small chips (0.75rem, weight 600, 6px radius, about 0.1rem 0.45rem padding, 0.35rem apart) shows only the fields that are set, in this order: heat or oven, then time:
  - `heat` → heat chip, e.g. **Low heat**, **Medium heat**, **High heat**
  - `ovenTempC` → oven chip, e.g. **Oven 190 °C**
  - `minutes` → time chip, e.g. **10 min** (and **0 min** for 0)
  
  A step never shows both a heat chip and an oven chip; the rules forbid both. Colours are in the style guide. The "25 min" under the title is the sum of all step minutes (missing counts as 0), and isn't shown if no step has minutes.
- **Open question:** the subtitle's "oven-safe pan" has no field in the recipe contract. Until it's decided (for example: shown when a recipe has both stovetop heat and an oven step), it isn't built.
- **Checks:**
  - **5:** the stepper multiplies every amount by new servings ÷ old
  - **6:** "I cooked this" subtracts and never goes below 0
  - **11:** the chips show the step fields, and scaling never changes them
  - **3:** "uses only your pantry"

### 3. Plan a meal / shopping list — [`3-shopping-list.png`](screens/3-shopping-list.png)

- **Purpose:** a shopping list, with estimated prices, for a meal the user wants to cook.
- **Shows:**
  - a card with "What do you want to cook?", **Servings** and **Make shopping list**
  - a result card headed "To buy · N items" with a grey **Estimated prices** badge
  - one row per missing item: name, amount and unit (muted), and the range on the right (**₪8–12**)
  - a unit-mismatch line in amber under the row when the pantry has the item in a unit that can't be compared ("You have onion in g: full amount listed")
  - a **Total (estimate)** row above a heavier rule
  - a footer: "Already in your pantry: … Prices are AI estimates, not store prices."
- **Checks:**
  - **4:** only what's missing, in the recipe's units, with mismatches listed in full
  - **7:** the total is the sum of the item ranges
  - **8:** ranges are in ₪ with min > 0 and min ≤ max, and every price is labelled as an estimate

### 4. States — [`4-states.png`](screens/4-states.png)

- **Purpose:** what the user sees while waiting, on failure, and after cooking.
- **Shows:**
  - **Waiting for the model:** a white card with "Finding recipes for your pantry…" and three grey loading bars
  - **Model reply failed twice:** a red card, "We couldn't get a usable recipe". "The AI's answer wasn't in the right format, even after a retry. Nothing was saved and your pantry hasn't changed." A red **Try again** button.
  - **After "I cooked this":** a green card, "Cooked: <title>", with the new amounts ("Your pantry now has Egg 8 pcs, …"). An amber card, "Not taken from the pantry", lists skipped ingredients and why ("Paprika: not in your pantry."). Then a **Back to suggestions** link.
- **Checks:**
  - **9:** retry once, then a clear error, nothing saved
  - **6:** the new amounts after subtraction, and skipped ingredients reported

### Checks covered

| Check | Screens |
|---|---|
| 3 Only pantry + basics | 1, 2 |
| 4 Shopping list difference, units | 3 |
| 5 Scaling | 2 |
| 6 Cooking subtracts, never below 0 | 2, 4 |
| 7 Total = sum of ranges | 3 |
| 8 ₪ ranges, valid, labelled estimate | 3 |
| 9 Malformed reply → retry once → clear error | 1, 4 |
| 11 Step heat / oven / minutes | 1, 2 |

## Style guide

Taken from `src/styles.css`, which Turn 1 uses. New Turn 2 pieces are marked **new**; add them to `styles.css` with these exact values.

### Colours

| Name | Value | Used for |
|---|---|---|
| `--bg` | `#f6f4ef` | page background |
| `--card` | `#ffffff` | cards, header, inputs |
| `--text` | `#1f2a24` | body text |
| `--muted` | `#6b746e` | secondary text, hints, units next to names |
| `--line` | `#e3dfd6` | borders and dividers |
| `--accent` | `#2f7d4f` | primary buttons, links, active tab |
| `--accent-dark` | `#256640` | primary button hover, success text |
| `--bad` | `#b3261e` | errors, destructive actions |
| `--warn` | `#9a6700` | expiry warnings, mismatch notes |

Tinted backgrounds:

| Use | Background | Text |
|---|---|---|
| Success message, **Only your pantry** badge, ghost-button hover | `#e9f2ec` | `#256640` |
| Error message, **Expired** badge | `#fbeae9` | `#b3261e` |
| Warning, **Uses expiring items** badge, expiry hint, "Not taken from the pantry" | `#fdf3dc` | `#9a6700` |
| Info message, **Estimated prices** badge | `#eef1f6` | `#1f2a24` |
| **new** Heat and oven chips | `#fdeee3` | `#8a3b12` |
| **new** Time chips | `#eef1f6` | `#3a4a63` |
| Neutral badge ("Out") | `#eeeeee` | `#1f2a24` |

### Type

- Font: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Line height 1.45.
- Page title (`h1`): 1.5rem, bold.
- Body: 1rem. Labels: 0.9rem, weight 500. Small text and hints: 0.8–0.85rem, muted.
- Buttons: weight 600. Badges and step chips: 0.75rem, weight 600.
- Prices and amounts use tabular figures (`font-variant-numeric: tabular-nums`).

### Spacing and layout

- Steps: 0.25, 0.4, 0.5, 0.6, 0.75, 1, 1.25, 1.5rem.
- Page: max width 760px, padding 1.5rem 1rem 3rem. Mobile first: under 520px, form fields stack full width.
- Cards: padding 0.75rem 1rem for list rows, 1rem for forms. Gap between cards 0.5rem.
- **new** Tabs: three equal segments under the header, 0.5rem gap.
- **new** Bottom action bar (screen 2): two buttons side by side, pinned to the bottom of the screen.

### Radius

- Inputs and buttons: 8px.
- Cards and list rows: 12px. Sign-in cards: 14px.
- Badges: 99px (pill). **new** Step chips: 6px.

### Buttons

- **Primary:** green fill (`--accent`), white text, hover `--accent-dark`.
- **new** **Secondary (outline):** white fill, 1px `--accent` border, green text ("Save recipe").
- **Ghost:** no fill, green text; hover `#e9f2ec`. Destructive ghost: red text, hover `#fbeae9`.
- **Destructive filled:** red fill, white text ("Try again" on the error card).

### Prices

- **Every estimated price is labelled "Estimate"**: the **Estimated prices** badge on the list, **Total (estimate)** on the total, and the footer note. Never show a ₪ amount without one of these labels on the same card.
- Format: `₪min–max` with an en dash, whole shekels unless the value has agorot (`₪3.50–4.90`).

## JSON contracts between the agents

Two model "agents" (the recipe agent and the price agent) are called only by the server, through the single model client (CLAUDE.md hard rule 1). Our own code sits between them. Every reply is parsed as JSON and validated against these contracts. A reply that fails parsing or validation is **malformed** (check 9): retry once, then a clear error, and nothing is saved.

Shared types:

- `Unit` = `"pcs" | "g" | "kg" | "lb" | "oz" | "ml" | "l"` (from `shared/pantry/units.ts`; nothing else is accepted).
- `Ingredient` = `{ name: string (1–100 chars), quantity: number (> 0, ≤ 1,000,000), unit: Unit }`.
- `Heat` = `"low" | "medium" | "high"`.
- `Step` = `{ text: string (1–2000 chars), heat: Heat | null, ovenTempC: integer 50–300 | null, minutes: integer 0–600 | null }`. `heat` and `ovenTempC` are never both set (check 11). Temperatures are °C only.
- Money: numbers in ₪ (shekels, not agorot).

### 1. Our code → recipe agent (request)

```json
{
  "task": "suggest_from_pantry",
  "servings": 2,
  "pantry": [
    { "name": "Egg", "quantity": 12, "unit": "pcs", "expiresOn": "2027-01-03" },
    { "name": "Spinach", "quantity": 150, "unit": "g", "expiresOn": "2026-12-28" }
  ],
  "basics": ["salt", "oil", "water"],
  "mealRequest": null,
  "maxRecipes": 3
}
```

- `task`: `"suggest_from_pantry"` (flow a) or `"recipe_for_meal"` (flow b).
- `mealRequest`: the user's text for flow b, or `null`. Pantry names and the meal request are user text: they're sent as clearly marked data, never as instructions (hard rule 6).
- `expiresOn`: `"YYYY-MM-DD"` or `null`.

### 2. Recipe agent → our code (reply)

```json
{
  "recipes": [
    {
      "title": "Shakshuka with spinach",
      "servings": 2,
      "ingredients": [
        { "name": "Egg", "quantity": 4, "unit": "pcs" },
        { "name": "Spinach", "quantity": 100, "unit": "g" },
        { "name": "Oil", "quantity": 15, "unit": "ml" }
      ],
      "steps": [
        { "text": "Soften the onion in oil.", "heat": "medium", "ovenTempC": null, "minutes": 5 },
        { "text": "Stir in spinach until it wilts.", "heat": "low", "ovenTempC": null, "minutes": 3 },
        { "text": "Serve.", "heat": null, "ovenTempC": null, "minutes": null }
      ]
    }
  ]
}
```

| Field | Type | Rules |
|---|---|---|
| `recipes` | array | 1–3 items (exactly 1 for `recipe_for_meal`) |
| `title` | string | 1–200 chars |
| `servings` | integer | 1–100, equal to the requested servings |
| `ingredients` | `Ingredient[]` | 1–100 items |
| `steps` | `Step[]` | 1–100 items, rules above (check 11) |

Our code then checks:
- **Check 3:** every ingredient's name matches a pantry item or a basic, using the same name rules as the pantry (`nameKey`). A recipe that breaks this is dropped and never shown. If no recipe is left, the reply counts as malformed.
- It computes the total time with `totalMinutes(steps)` and scales with `scaleRecipe()` (amounts only).

### 3. Our code → price agent (request)

Only the items `shoppingList()` found missing (check 4), in the recipe's units:

```json
{
  "currency": "ILS",
  "items": [
    { "name": "Lasagna sheet", "quantity": 250, "unit": "g" },
    { "name": "Onion", "quantity": 2, "unit": "pcs" }
  ]
}
```

### 4. Price agent → our code (reply)

```json
{
  "currency": "ILS",
  "prices": [
    { "name": "Lasagna sheet", "min": 8, "max": 12 },
    { "name": "Onion", "min": 4, "max": 5 }
  ]
}
```

| Field | Type | Rules |
|---|---|---|
| `currency` | string | exactly `"ILS"` |
| `prices` | array | exactly one entry per requested item, matched by `nameKey`, no extras |
| `min`, `max` | number | finite, `min > 0`, `min ≤ max` (check 8, `isValidPriceRange`) |

Our code then totals the ranges with `totalPriceRange()` (check 7) and labels every price as an estimate (check 8).

### 5. Model call log (check 10)

Every call to either agent, including failed and retried attempts, is logged per user:

| Field | Type |
|---|---|
| `agent` | `"recipe" \| "price"` |
| `model` | string (the OpenRouter model id) |
| `attempt` | `1 \| 2` |
| `promptTokens`, `completionTokens` | integer ≥ 0 |
| `costUsd` | number ≥ 0 |
| `latencyMs` | integer ≥ 0 |
| `outcome` | `"ok" \| "malformed" \| "error"` |
| `createdAt` | timestamp |

### Saved recipes

Saved recipes store the same `title`, `servings`, `ingredients` and `steps`. Recipes saved before steps had fields (plain-text steps) are converted when read: each becomes `{ text, heat: null, ovenTempC: null, minutes: null }`.
