-- The only way a customer order gets into the database.
-- Only the server (secret key) may call it. Everything from the browser is checked here,
-- and every price is read from the database, inside one transaction.

create function public.place_order(
  p_slug text,
  p_token text,
  p_key uuid,              -- same key sent again = same order, not a second one
  p_items jsonb,           -- [{"variant_id": "...", "quantity": 2}]
  p_note text,
  p_expected_total int     -- what the customer's screen showed; used only to refuse
) returns table (order_number int, total_paise int)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_restaurant uuid;
  v_accepting boolean;
  v_table uuid;
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_lines int;
  v_found int;
  v_total bigint;
  v_number int;
  v_order uuid;
begin
  select id, accepting_orders into v_restaurant, v_accepting
    from public.restaurants where slug = p_slug and is_active;
  if v_restaurant is null then raise exception 'table_not_found'; end if;

  select id into v_table from public.dining_tables
    where restaurant_id = v_restaurant and qr_token = p_token and is_active;
  if v_table is null then raise exception 'table_not_found'; end if;

  -- One order at a time per restaurant, so two taps cannot both get through.
  perform pg_advisory_xact_lock(hashtext(v_restaurant::text));

  return query select o.order_number, o.total_paise from public.orders o
    where o.restaurant_id = v_restaurant and o.idempotency_key = p_key and o.table_id = v_table;
  if found then return; end if;

  if not v_accepting then raise exception 'not_accepting'; end if;

  if (select count(*) from public.orders o
      where o.restaurant_id = v_restaurant and o.table_id = v_table and o.status = 'new'
        and o.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too_many_orders';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'bad_items'; end if;
  v_lines := jsonb_array_length(p_items);
  if v_lines < 1 or v_lines > 30 then raise exception 'bad_items'; end if;
  if exists (select 1 from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
             where x.variant_id is null or x.quantity is null or x.quantity not between 1 and 20)
     or (select count(distinct x.variant_id) from jsonb_to_recordset(p_items) as x(variant_id uuid)) <> v_lines then
    raise exception 'bad_items';
  end if;

  -- Lock the chosen prices and items so they cannot change while we save.
  perform 1 from public.item_variants v
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = v.restaurant_id
    where v.restaurant_id = v_restaurant
      and v.id in (select x.variant_id from jsonb_to_recordset(p_items) as x(variant_id uuid))
    for share;

  select count(*), sum(v.price_paise::bigint * x.quantity) into v_found, v_total
    from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
    join public.item_variants v on v.id = x.variant_id and v.restaurant_id = v_restaurant and v.archived_at is null
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = v_restaurant
      and i.archived_at is null and i.is_available
    join public.categories c on c.id = i.category_id and c.restaurant_id = v_restaurant and c.is_active;
  if v_found <> v_lines then raise exception 'item_unavailable'; end if;
  if v_total <> p_expected_total or p_expected_total is null then raise exception 'price_changed'; end if;

  insert into public.order_counters as n (restaurant_id, business_date, last_number)
    values (v_restaurant, v_today, 1)
    on conflict (restaurant_id, business_date) do update set last_number = n.last_number + 1
    returning n.last_number into v_number;
  -- Numbers already used (for example by test rows) are skipped.
  select greatest(v_number, coalesce(max(o.order_number), 0) + 1) into v_number
    from public.orders o where o.restaurant_id = v_restaurant and o.business_date = v_today;
  update public.order_counters set last_number = v_number
    where restaurant_id = v_restaurant and business_date = v_today;

  insert into public.orders (restaurant_id, table_id, business_date, order_number, total_paise, note, idempotency_key)
    values (v_restaurant, v_table, v_today, v_number, v_total, coalesce(p_note, ''), p_key)
    returning id into v_order;

  -- Names and prices are copied, so later menu edits do not change this order.
  insert into public.order_items (restaurant_id, order_id, menu_item_id, variant_id, item_name, variant_name, unit_price_paise, quantity)
    select v_restaurant, v_order, i.id, v.id, i.name, v.name, v.price_paise, x.quantity
    from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
    join public.item_variants v on v.id = x.variant_id and v.restaurant_id = v_restaurant
    join public.menu_items i on i.id = v.menu_item_id and i.restaurant_id = v_restaurant;

  return query select v_number, v_total::int;
end $$;

revoke all on function public.place_order(text, text, uuid, jsonb, text, int) from public, anon, authenticated;
grant execute on function public.place_order(text, text, uuid, jsonb, text, int) to service_role;
