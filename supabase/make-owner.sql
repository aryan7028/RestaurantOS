-- 1. In Supabase: Authentication > Users > Add user.
-- 2. Put that email below and run this in the SQL Editor.
insert into public.restaurant_members (restaurant_id, user_id, role)
select r.id, u.id, 'owner'
from public.restaurants r, auth.users u
where r.slug = 'demo-cafe' and u.email = 'gaikwadaryan779@gmail.com';
