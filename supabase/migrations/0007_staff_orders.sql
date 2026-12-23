-- Staff can place orders for a table. Customer and staff orders share one saving function,
-- so prices and availability are checked the same way for both.

-- Not callable by any user: only the two functions below use it, after their own checks.
create function private.save_order(
  p_restaurant uuid, p_table uuid, p_key uuid, p_items jsonb, p_note text,
  p_expected_total int, p_source public.order_source
) returns table (order_number int, total_paise int)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_lines int;
  v_found int;
  v_total bigint;
  v_number int;
  v_order uuid;
begin
  -- One order at a time per restaurant, so two taps cannot both get through.
  perform pg_advisory_xact_lock(hashtext(p_restaurant::text));

  return query select o.order_number, o.total_paise from public.orders o
    where o.restaurant_id = p_restaurant and o.idempotency_key = p_key and o.table_id = p_table;
  if found then return; end if;

  -- Limits that apply to customers only.
  if p_source = 'customer' then
    if not (select r.accepting_orders from public.restaurants r where r.id = p_restaurant) then
      raise exception 'not_accepting';
    end if;
    if (select count(*) from public.orders o
        where o.restaurant_id = p_restaurant and o.table_id = p_table and o.status = 'new'
          and o.source = 'customer' and o.created_at > now() - interval '10 minutes') >= 5 then
      raise exception 'too_many_orders';
    end if;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'bad_items'; end if;
  v_lines := jsonb_array_length(p_items);
  if v_lines < 1 or v_lines > 30 then raise exception 'bad_items'; end if;
  if exists (select 1 from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
             where x.variant_id is null or x.quantity is null or x.quantity not between 1 and 20)
     or (select count(distinct x.variant_id) from jsonb_to_recordset(p_items) as x(variant_id uuid)) <> v_lines then
    raise exception 'bad_items';
  end if;

  perform 1 from public.item_variants v
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = v.restaurant_id
    where v.restaurant_id = p_restaurant
      and v.id in (select x.variant_id from jsonb_to_recordset(p_items) as x(variant_id uuid))
    for share;

  select count(*), sum(v.price_paise::bigint * x.quantity) into v_found, v_total
    from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
    join public.item_variants v on v.id = x.variant_id and v.restaurant_id = p_restaurant and v.archived_at is null
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = p_restaurant
      and i.archived_at is null and i.is_available
    join public.categories c on c.id = i.category_id and c.restaurant_id = p_restaurant and c.is_active;
  if v_found <> v_lines then raise exception 'item_unavailable'; end if;
  if p_expected_total is null or v_total <> p_expected_total then raise exception 'price_changed'; end if;

  insert into public.order_counters as n (restaurant_id, business_date, last_number)
    values (p_restaurant, v_today, 1)
    on conflict (restaurant_id, business_date) do update set last_number = n.last_number + 1
    returning n.last_number into v_number;
  select greatest(v_number, coalesce(max(o.order_number), 0) + 1) into v_number
    from public.orders o where o.restaurant_id = p_restaurant and o.business_date = v_today;
  update public.order_counters set last_number = v_number
    where restaurant_id = p_restaurant and business_date = v_today;

  insert into public.orders (restaurant_id, table_id, business_date, order_number, total_paise, note, idempotency_key, source)
    values (p_restaurant, p_table, v_today, v_number, v_total, coalesce(p_note, ''), p_key, p_source)
    returning id into v_order;

  insert into public.order_items (restaurant_id, order_id, menu_item_id, variant_id, item_name, variant_name, unit_price_paise, quantity)
    select p_restaurant, v_order, i.id, v.id, i.name, v.name, v.price_paise, x.quantity
    from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
    join public.item_variants v on v.id = x.variant_id and v.restaurant_id = p_restaurant
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = p_restaurant;

  return query select v_number, v_total::int;
end $$;
revoke all on function private.save_order(uuid, uuid, uuid, jsonb, text, int, public.order_source) from public, anon, authenticated;

-- Customer orders: same name and permissions as before (server only).
create or replace function public.place_order(
  p_slug text, p_token text, p_key uuid, p_items jsonb, p_note text, p_expected_total int
) returns table (order_number int, total_paise int)
language plpgsql security definer set search_path = '' as $$
declare
  v_restaurant uuid;
  v_table uuid;
begin
  select id into v_restaurant from public.restaurants where slug = p_slug and is_active;
  select id into v_table from public.dining_tables
    where restaurant_id = v_restaurant and qr_token = p_token and is_active;
  if v_table is null then raise exception 'table_not_found'; end if;
  return query select * from private.save_order(v_restaurant, v_table, p_key, p_items, p_note, p_expected_total, 'customer');
end $$;

-- Staff orders: the logged-in person must be owner, manager or waiter of the table's restaurant.
create function public.place_staff_order(
  p_table_id uuid, p_key uuid, p_items jsonb, p_note text, p_expected_total int
) returns table (order_number int, total_paise int)
language plpgsql security definer set search_path = '' as $$
declare
  v_restaurant uuid;
begin
  select restaurant_id into v_restaurant from public.dining_tables where id = p_table_id and is_active;
  if v_restaurant is null or not private.has_role(v_restaurant, '{owner,manager,waiter}') then
    raise exception 'table_not_found';
  end if;
  return query select * from private.save_order(v_restaurant, p_table_id, p_key, p_items, p_note, p_expected_total, 'staff');
end $$;
revoke all on function public.place_staff_order(uuid, uuid, jsonb, text, int) from public, anon;
grant execute on function public.place_staff_order(uuid, uuid, jsonb, text, int) to authenticated;
