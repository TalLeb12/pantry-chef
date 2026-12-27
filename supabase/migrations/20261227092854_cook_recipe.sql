-- Cooking is all-or-nothing (docs/framing.md, revision 2026-12-27).
--
-- /api/cook works out the new amounts in plain TypeScript (applyCooking, check 6) and passes
-- them here. This function only writes: every pantry update and the log entry run in ONE
-- transaction, so either all of it is saved or none of it is.
--
-- p_updates: [{ "id": uuid, "quantity": new amount, "expected": amount when the pantry was read }]
-- An update applies only if the item still has its expected amount. If any item was removed,
-- changed meanwhile, or isn't the caller's (row-level security hides it), the function raises
-- PC409 and everything already done in this call is rolled back.
--
-- SECURITY INVOKER: it runs as the signed-in user, so the existing row-level security policies
-- and grants still decide what they can touch.

create function public.cook_recipe(
  p_updates jsonb,
  p_recipe_title text,
  p_servings integer,
  p_ingredients jsonb
)
returns public.cooking_log
language plpgsql
security invoker
set search_path = ''
as $$
declare
  u jsonb;
  changed integer;
  entry public.cooking_log;
begin
  if jsonb_typeof(p_updates) is distinct from 'array' then
    raise exception 'p_updates must be a JSON array' using errcode = '22023';
  end if;

  for u in select value from jsonb_array_elements(p_updates) loop
    update public.pantry_items
       set quantity = (u ->> 'quantity')::numeric
     where id = (u ->> 'id')::uuid
       and quantity = (u ->> 'expected')::numeric;

    get diagnostics changed = row_count;
    if changed <> 1 then
      raise exception 'Pantry item % was removed or changed while cooking', u ->> 'id'
        using errcode = 'PC409';
    end if;
  end loop;

  insert into public.cooking_log (user_id, recipe_title, servings, ingredients)
  values ((select auth.uid()), p_recipe_title, p_servings, p_ingredients)
  returning * into entry;

  return entry;
end;
$$;

-- Only signed-in users may call it; not signed in = no access (as for every table).
revoke all on function public.cook_recipe(jsonb, text, integer, jsonb) from public, anon;
grant execute on function public.cook_recipe(jsonb, text, integer, jsonb) to authenticated;
