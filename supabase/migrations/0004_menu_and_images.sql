-- Image storage, and one function that saves a menu item with its prices together.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 1048576, array['image/jpeg','image/png','image/webp']);

-- Files are stored as <restaurant_id>/<random>.jpg, so the folder says who owns them.
create function private.manages_folder(folder text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.restaurant_members m
    join public.restaurants r on r.id = m.restaurant_id
    where m.restaurant_id::text = folder and m.user_id = auth.uid()
      and m.role in ('owner', 'manager') and r.is_active
  );
$$;
revoke all on function private.manages_folder(text) from public;
grant execute on function private.manages_folder(text) to authenticated;

create policy "managers upload images" on storage.objects for insert to authenticated
  with check (bucket_id = 'menu-images' and private.manages_folder((storage.foldername(name))[1]));
create policy "managers list images" on storage.objects for select to authenticated
  using (bucket_id = 'menu-images' and private.manages_folder((storage.foldername(name))[1]));
create policy "managers delete images" on storage.objects for delete to authenticated
  using (bucket_id = 'menu-images' and private.manages_folder((storage.foldername(name))[1]));

create unique index item_variants_name on public.item_variants (restaurant_id, menu_item_id, name);

-- "security invoker": runs as the logged-in user, so Row Level Security still applies.
-- A function is one transaction: the item and its prices are saved together or not at all.
create function public.save_menu_item(
  p_restaurant_id uuid, p_item_id uuid, p_category_id uuid, p_name text, p_description text,
  p_food_type public.food_type, p_image_path text, p_variants jsonb
) returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_item_id;
  v jsonb;
begin
  if jsonb_array_length(p_variants) not between 1 and 5 then
    raise exception 'An item needs 1 to 5 prices';
  end if;

  if v_id is null then
    insert into public.menu_items (restaurant_id, category_id, name, description, food_type, image_path)
    values (p_restaurant_id, p_category_id, p_name, p_description, p_food_type, p_image_path)
    returning id into v_id;
  else
    update public.menu_items set category_id = p_category_id, name = p_name, description = p_description,
      food_type = p_food_type, image_path = coalesce(p_image_path, image_path)
    where id = v_id and restaurant_id = p_restaurant_id;
    if not found then raise exception 'Item not found'; end if;
  end if;

  -- Retire sizes that are no longer listed (old orders still point to them).
  update public.item_variants set archived_at = now()
  where restaurant_id = p_restaurant_id and menu_item_id = v_id and archived_at is null
    and name not in (select x->>'name' from jsonb_array_elements(p_variants) x);

  for v in select * from jsonb_array_elements(p_variants) loop
    update public.item_variants
    set price_paise = (v->>'price_paise')::int, sort_order = (v->>'sort_order')::int, archived_at = null
    where restaurant_id = p_restaurant_id and menu_item_id = v_id and name = v->>'name';
    if not found then
      insert into public.item_variants (restaurant_id, menu_item_id, name, price_paise, sort_order)
      values (p_restaurant_id, v_id, v->>'name', (v->>'price_paise')::int, (v->>'sort_order')::int);
    end if;
  end loop;
  return v_id;
end $$;
revoke all on function public.save_menu_item from public, anon;
grant execute on function public.save_menu_item to authenticated;
