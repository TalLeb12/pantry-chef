# Pantry Chef: Turn 1 as built

Documented on 2026-12-27, after Turn 1 was built. Turn 1 had no design step; this records what was built so later turns have a design to work from.

Everything here is described from the code in `src/` as it stands. The colours, type, spacing and radius it uses are the ones in the style guide in [`README.md`](README.md#style-guide). The rules behind the behaviour are in [`../framing.md`](../framing.md) ("Turn 1 decisions").

## How the app moves between screens

- One page app with five addresses: `/` (pantry), `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`. `src/router.tsx` switches screens without reloading. Netlify serves `index.html` for every address.
- While the app checks whether someone is signed in, it shows a centred grey "Loading…".
- **Not signed in:** `/sign-up` and `/forgot-password` show those screens. Every other address shows **Sign in**.
- **Signed in:** every address shows the **Pantry**, and the address bar changes to `/`.
- **`/reset-password`** shows **Set a new password** whether or not the user is signed in. The reset link in the email signs the user in for this one purpose. When the app sees that kind of sign-in (`PASSWORD_RECOVERY`), it moves to this screen.
- Data comes only from our own API (`src/api.ts`), with the signed-in user's token. If the API answers 401 while the app thinks the user is signed in, the app signs them out, which shows Sign in.

## Account screens

All four use the same centred white card on the beige page: max width 400px, 14px corners, 1.75rem padding. Each card has "🥕 Pantry Chef" at the top, then the screen title as `h1`, then a form with fields stacked 0.9rem apart and a full-width green button. Links to the other screens sit under the form. Errors appear above the button in a red message box; successes in a green one. While a request is running, the button is disabled and its label changes (for example "Signing in…").

### Sign in (`src/pages/SignIn.tsx`)

- **Fields:** "Email or username" (focused on open) and "Password".
- **Button:** "Sign in". It sends both values to `/api/login`, which accepts either an email or a username. On success the session is stored and the Pantry opens.
- **Errors:**
  - "Wrong email/username or password", the same for every wrong guess
  - "Please confirm your email first: check your inbox for the link."
  - a message when the server is unreachable
- **Links:** "Forgot password?" and "New here? Create an account".

### Sign up (`src/pages/SignUp.tsx`)

- **Fields:**
  - "Username": 3–20 letters, numbers or `_`, with that hint shown under it
  - "Email"
  - "Password": at least 8 characters, with the hint "At least 8 characters"
  - "Confirm password"
- **Checks before sending:** the browser checks the username pattern, the email shape and the length. The screen itself shows "The two passwords don't match." without calling the server.
- **Button:** "Create account", which sends the form to `/api/signup`.
- **Errors from the server:**
  - "That username is taken. Try another one."
  - "An account with this email already exists. Sign in, or use 'Forgot password?' if you don't remember it."
  - field errors, such as an invalid username
- **On success:** the card changes to **Check your email**, with the server's green message ("Almost done! Check your email and click the link to confirm your account.") and a "Back to sign in" link. The confirm link in the email opens the app signed in.

### Forgot password (`src/pages/ForgotPassword.tsx`)

- **Text:** "Enter your account's email and we'll send you a link to set a new password."
- **Field:** "Email". **Button:** "Send reset link". The link in the email goes to `/reset-password` on the same site.
- **After sending:** the form is replaced by a green message: "If an account exists for <email>, we sent a link to reset your password. Check your inbox (and spam folder)." The message is the same whether or not the email has an account.
- **Only error shown:** "Too many emails were sent. Please wait a few minutes and try again." (Supabase's email limit).
- **Link:** "Back to sign in".

### Set a new password (`src/pages/ResetPassword.tsx`)

- **Opened from the reset link:** "New password" (with the hint "At least 8 characters") and "Confirm new password". **Button:** "Save new password".
- **Errors:**
  - "Password must be at least 8 characters."
  - "The two passwords don't match."
  - any error from Supabase
- **On success:** the Pantry opens.
- **Opened without a valid link:** a red message, "This reset link is invalid or has expired.", and a "Send a new link" link to Forgot password.

## Pantry (`src/pages/Pantry.tsx`)

### Header

A white bar across the top with a bottom border. "🥕 Pantry Chef" on the left. On the right: the username, or the email if the account has no username, and a green **Sign out** ghost button.

### Page

Centred, max width 760px. Title **My pantry**.

### Add form

A white card with fields in one row that wraps, stacking full width on screens under 520px:
- **Item:** text, up to 100 characters, placeholder "e.g. Tomatoes"
- **Amount:** a number above 0
- **Unit:** a dropdown with pcs (pieces), g, kg, lb, oz, ml and l; the default is pcs
- **Expires (optional):** a date picker that doesn't allow dates before today, Israel time
- **Add** button

After a successful add, the fields clear and a green message shows either:
- "Added Tomato." for a new item, or
- "Added to your Tomato: you now have 5 pcs." when the name matched an existing item and the amounts were merged

Errors from the server show in red. Examples:
- a unit that can't be converted: "Tomato is stored in pcs, which can't be converted from g. Add it in a matching unit."
- an expiry date that has passed: "That expiry date has already passed. Expired items can't be added to the pantry."

### List

- Items sorted by name, one white card per item (12px corners, 0.5rem apart).
- **Top line:** the name in bold on the left; the amount and unit on the right, up to 2 decimals.
- **Second line:** the expiry, then the **Edit** and **Remove** ghost buttons. The expiry shows as one of:
  - "No expiry date", in grey
  - "Expires 5 Jan 2027", in grey, when more than 3 days away
  - an amber badge, "Expires today" or "Expires in N days", within 3 days
  - a red badge, "Expired 20 Dec 2026", when the date has passed
- An item with amount 0 shows a grey **Out** badge next to the amount, and its card is faded.
- **Remove** asks "Remove Tomato from your pantry?" in the browser's confirm dialog, then shows "Removed Tomato."
- Empty pantry: "Your pantry is empty. Add what you have at home above."
- While loading: "Loading…".

### Edit

**Edit** turns the card into the same form, filled in, with **Save** and **Cancel**.
- The date picker blocks past dates only once the date is changed. That way an item that has already expired can still have its amount or name edited.
- The expiry date is sent to the server only when it changed.
- On success: "Saved Tomato."
- Renaming to a name already in the pantry is refused: "You already have Egg in your pantry. Add to that item instead."

## Differences from the Turn 2 design

The Turn 2 screens add things Turn 1 doesn't have yet:
- the **Pantry / Cook / Shop** tabs
- a header without the 🥕 and without the Sign out button in view
- the outline **Save recipe** button and the bottom action bar
- step chips

When Turn 2 changes the header, the pantry screen should get the tabs too, so all screens match.
