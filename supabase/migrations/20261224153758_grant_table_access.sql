-- Let signed-in users reach the tables at all.
--
-- Newer Supabase projects don't grant table privileges to the `authenticated` role
-- automatically, so every API call failed with "permission denied". These grants open
-- the door only for signed-in users; the row-level security policies in the first
-- migration still limit each of them to their own rows. `anon` (not signed in) still
-- gets nothing.

grant select on table public.profiles to authenticated;

grant select, insert, update, delete on table public.pantry_items to authenticated;
grant select, insert, update, delete on table public.saved_recipes to authenticated;

-- The cooking log is a history: add and read only, matching its policies.
grant select, insert on table public.cooking_log to authenticated;
