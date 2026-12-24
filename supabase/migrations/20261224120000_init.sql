-- Pantry Chef: Turn 1 database.
-- Applied with `npx supabase db push --remote` (preview first with --dry-run, and only after the user's OK).
--
-- Every table that holds user data has row-level security, and its policies let a
-- user see and change only their own rows (CLAUDE.md hard rule 5, framing check 2).
-- The anon role (not signed in) gets no access to any table.

-- ─── Profiles: one per account, holds the username ─────────────────────────────

create table public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  created_at  timestamptz not null default now()
);

-- Usernames are unique ignoring case: "Tal" and "tal" are the same username.
create unique index profiles_username_lower_key on public.profiles (lower(username));

alter table public.profiles enable row level security;

create policy "profiles: read own" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
-- No insert/update/delete policies: profiles are only made by the trigger below.

-- Makes the profile when an account is created, from the username given at sign-up.
-- Accounts created without a username (e.g. test users added in the dashboard) get no
-- profile and can sign in by email only.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ? 'username' then
    insert into public.profiles (id, username)
    values (new.id, new.raw_user_meta_data ->> 'username');
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Username sign-in: the server looks up the email behind a username. Only the
-- service role (server side) may call these, so nobody can find emails from usernames.
create function public.email_for_username(p_username text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(p_username);
$$;

create function public.is_username_taken(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where lower(username) = lower(p_username));
$$;

revoke all on function public.email_for_username(text) from public, anon, authenticated;
revoke all on function public.is_username_taken(text) from public, anon, authenticated;
grant execute on function public.email_for_username(text) to service_role;
grant execute on function public.is_username_taken(text) to service_role;

-- ─── Pantry ────────────────────────────────────────────────────────────────────

create table public.pantry_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(name) between 1 and 100),  -- shown, e.g. "Cherry tomato"
  name_key    text not null check (length(name_key) between 1 and 100), -- matching key, e.g. "cherry tomato"
  quantity    numeric not null check (quantity >= 0),
  unit        text not null check (unit in ('pcs', 'g', 'kg', 'lb', 'oz', 'ml', 'l')),
  expires_on  date,
  created_at  timestamptz not null default now(),
  -- One row per item per user: adding "tomatoes" to "Tomato" adds to the same row.
  unique (user_id, name_key)
);

create index pantry_items_user_id_idx on public.pantry_items (user_id);

-- ─── Saved recipes ─────────────────────────────────────────────────────────────

create table public.saved_recipes (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (length(title) between 1 and 200),
  servings     integer not null check (servings >= 1),
  ingredients  jsonb not null,  -- [{ name, quantity, unit }]
  steps        jsonb not null,  -- [ "step 1", ... ]
  created_at   timestamptz not null default now()
);

create index saved_recipes_user_id_idx on public.saved_recipes (user_id);

-- ─── Cooking log ───────────────────────────────────────────────────────────────

create table public.cooking_log (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  recipe_title  text not null check (length(recipe_title) between 1 and 200),
  servings      integer not null check (servings >= 1),
  ingredients   jsonb not null,  -- what was used: [{ name, quantity, unit }]
  cooked_at     timestamptz not null default now()
);

create index cooking_log_user_id_idx on public.cooking_log (user_id, cooked_at desc);

-- ─── Row-level security: own rows only ─────────────────────────────────────────

alter table public.pantry_items  enable row level security;
alter table public.saved_recipes enable row level security;
alter table public.cooking_log   enable row level security;

create policy "pantry_items: own rows" on public.pantry_items
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "saved_recipes: own rows" on public.saved_recipes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- The log is a history: rows can be added and read, not edited.
create policy "cooking_log: read own" on public.cooking_log
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "cooking_log: add own" on public.cooking_log
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- Not signed in = no access at all, even if a policy were added by mistake later.
revoke all on table public.profiles, public.pantry_items, public.saved_recipes, public.cooking_log from anon;
