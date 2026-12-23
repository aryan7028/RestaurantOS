-- Optional: a separate login for the kitchen tablet. It can see and move orders, not edit anything else.
-- 1. In Supabase: Authentication > Users > Add user.
-- 2. Put that email below and run this in the SQL Editor.
insert into public.restaurant_members (restaurant_id, user_id, role)
select r.id, u.id, 'kitchen'
from public.restaurants r, auth.users u
where r.slug = 'demo-cafe' and u.email = 'kitchen@example.com';
