-- Who can see and change what. Everything is closed first, then opened deliberately.

-- Helper: is the logged-in user a member of this restaurant with one of these roles?
-- It lives in a private schema so it cannot be called through the public API.
create schema if not exists private;

create function private.has_role(rid uuid, roles public.member_role[])
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.restaurant_members m
    join public.restaurants r on r.id = m.restaurant_id
    where m.restaurant_id = rid and m.user_id = auth.uid()
      and m.role = any (roles) and r.is_active
  );
$$;
revoke all on function private.has_role(uuid, public.member_role[]) from public;
grant usage on schema private to authenticated;
grant execute on function private.has_role(uuid, public.member_role[]) to authenticated;

-- Create a profile whenever a login is created.
create function private.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end $$;
create trigger create_profile after insert on auth.users
  for each row execute function private.create_profile();

-- Turn Row Level Security on everywhere and remove default access.
do $$
declare t text;
begin
  foreach t in array array['restaurants','profiles','restaurant_members','platform_admins',
    'categories','menu_items','item_variants','dining_tables','orders','order_items',
    'order_status_events','order_counters']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t); -- server code only
  end loop;
end $$;
-- Visitors who are not logged in (anon) get nothing at all.

-- What logged-in users may attempt. The policies below then limit WHICH rows.
grant select on public.restaurants, public.profiles, public.restaurant_members, public.categories,
  public.menu_items, public.item_variants, public.dining_tables, public.orders,
  public.order_items, public.order_status_events to authenticated;
grant update (name, logo_path, cover_path, address, phone, opening_hours, theme, accepting_orders)
  on public.restaurants to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant insert, delete on public.categories to authenticated;
grant update (name, sort_order, is_active) on public.categories to authenticated;
grant insert on public.menu_items, public.item_variants, public.dining_tables to authenticated;
grant update (category_id, name, description, food_type, image_path, is_available, archived_at)
  on public.menu_items to authenticated;
grant update (name, price_paise, sort_order, archived_at) on public.item_variants to authenticated;
grant update (label, qr_token, is_active) on public.dining_tables to authenticated;
grant update (status) on public.orders to authenticated;

create policy "members read their restaurant" on public.restaurants for select to authenticated
  using (private.has_role(id, '{owner,manager,kitchen,waiter}'));
create policy "managers edit their restaurant" on public.restaurants for update to authenticated
  using (private.has_role(id, '{owner,manager}')) with check (private.has_role(id, '{owner,manager}'));

create policy "read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Memberships are changed only by server code, so nobody can promote themselves.
create policy "read memberships" on public.restaurant_members for select to authenticated
  using (user_id = auth.uid() or private.has_role(restaurant_id, '{owner}'));

-- Menu and tables: every member reads, owners and managers write.
do $$
declare t text;
begin
  foreach t in array array['categories','menu_items','item_variants','dining_tables']
  loop
    execute format($f$create policy "members read" on public.%I for select to authenticated
      using (private.has_role(restaurant_id, '{owner,manager,kitchen,waiter}'))$f$, t);
    execute format($f$create policy "managers add" on public.%I for insert to authenticated
      with check (private.has_role(restaurant_id, '{owner,manager}'))$f$, t);
    execute format($f$create policy "managers edit" on public.%I for update to authenticated
      using (private.has_role(restaurant_id, '{owner,manager}'))
      with check (private.has_role(restaurant_id, '{owner,manager}'))$f$, t);
  end loop;
end $$;
create policy "managers delete" on public.categories for delete to authenticated
  using (private.has_role(restaurant_id, '{owner,manager}'));

-- Orders: kitchen sees only recent ones; others see the history.
create policy "staff read orders" on public.orders for select to authenticated using (
  private.has_role(restaurant_id, '{owner,manager,waiter}')
  or (private.has_role(restaurant_id, '{kitchen}')
      and business_date >= (now() at time zone 'Asia/Kolkata')::date - 1)
);
create policy "staff change status" on public.orders for update to authenticated
  using (private.has_role(restaurant_id, '{owner,manager,kitchen,waiter}'))
  with check (private.has_role(restaurant_id, '{owner,manager,kitchen,waiter}'));
-- No insert policy: orders are created by a server-only function (milestone 8).

-- You see an order's items only if you can see the order.
create policy "read items of visible orders" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "managers read history" on public.order_status_events for select to authenticated
  using (private.has_role(restaurant_id, '{owner,manager}'));

-- Only sensible status changes are allowed, and each one is recorded.
create function private.check_status_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = old.status then return new; end if;
  if not (
    (old.status = 'new' and new.status in ('preparing', 'cancelled')) or
    (old.status = 'preparing' and new.status in ('ready', 'cancelled')) or
    (old.status = 'ready' and new.status = 'served')
  ) then
    raise exception 'An order cannot go from % to %', old.status, new.status;
  end if;
  new.updated_at := now();
  insert into public.order_status_events (restaurant_id, order_id, from_status, to_status, changed_by)
  values (old.restaurant_id, old.id, old.status, new.status, auth.uid());
  return new;
end $$;
create trigger check_status_change before update of status on public.orders
  for each row execute function private.check_status_change();
