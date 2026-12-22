-- Saves one customer order, all or nothing. Only server code may call it.
create function public.place_order(
  p_slug text, p_table_token text, p_items jsonb, p_note text, p_expected_total int, p_key uuid
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  v_rid uuid; v_table uuid; v_open boolean;
  v_order public.orders;
  v_total int; v_found int; v_number int;
  v_date date := (now() at time zone 'Asia/Kolkata')::date;
begin
  select r.id, t.id, r.accepting_orders and r.is_active and t.is_active
    into v_rid, v_table, v_open
  from public.dining_tables t join public.restaurants r on r.id = t.restaurant_id
  where r.slug = p_slug and t.qr_token = p_table_token;
  if v_rid is null then raise exception 'closed'; end if;

  -- Two taps with the same key wait for each other here.
  perform pg_advisory_xact_lock(hashtextextended(v_rid::text || p_key::text, 0));
  select * into v_order from public.orders where restaurant_id = v_rid and idempotency_key = p_key;
  if found then
    return jsonb_build_object('number', v_order.order_number, 'token', v_order.public_token);
  end if;
  if not v_open then raise exception 'closed'; end if;

  if jsonb_array_length(p_items) not between 1 and 50 or exists (
    select 1 from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
    group by x.variant_id
    having x.variant_id is null or count(*) > 1 or bool_or(x.quantity is null or x.quantity not between 1 and 20)
  ) then raise exception 'invalid'; end if;

  -- Lock the prices so they cannot change while the order is being saved.
  perform 1 from public.item_variants v
  where v.restaurant_id = v_rid
    and v.id in (select x.variant_id from jsonb_to_recordset(p_items) as x(variant_id uuid))
  for share;

  select count(*), sum(v.price_paise * x.quantity) into v_found, v_total
  from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
  join public.item_variants v on v.id = x.variant_id and v.restaurant_id = v_rid and v.archived_at is null
  join public.menu_items i on i.id = v.menu_item_id and i.archived_at is null and i.is_available
  join public.categories c on c.id = i.category_id and c.is_active;
  if v_found <> jsonb_array_length(p_items) then raise exception 'unavailable'; end if;
  if v_total is distinct from p_expected_total then raise exception 'price_changed'; end if;

  insert into public.order_counters as n (restaurant_id, business_date, last_number)
  values (v_rid, v_date, 1)
  on conflict (restaurant_id, business_date) do update set last_number = n.last_number + 1
  returning last_number into v_number;

  insert into public.orders (restaurant_id, table_id, business_date, order_number, total_paise, note, idempotency_key)
  values (v_rid, v_table, v_date, v_number, v_total, trim(coalesce(p_note, '')), p_key)
  returning * into v_order;

  insert into public.order_items (restaurant_id, order_id, menu_item_id, variant_id, item_name, variant_name, unit_price_paise, quantity)
  select v_rid, v_order.id, i.id, v.id, i.name, v.name, v.price_paise, x.quantity
  from jsonb_to_recordset(p_items) as x(variant_id uuid, quantity int)
  join public.item_variants v on v.id = x.variant_id
  join public.menu_items i on i.id = v.menu_item_id;

  return jsonb_build_object('number', v_order.order_number, 'token', v_order.public_token);
end $$;
revoke all on function public.place_order from public, anon, authenticated;
grant execute on function public.place_order to service_role;
