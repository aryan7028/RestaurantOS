-- Adds one real restaurant and makes a login its owner. Run once per restaurant.
-- 1. Authentication > Users > Add user (tick "Auto Confirm User").
-- 2. Change the three values below, then run in the SQL Editor.
with new_restaurant as (
  insert into public.restaurants (slug, name)
  values ('their-cafe-name', 'Their Café Name')   -- slug: small letters, numbers and dashes
  returning id
)
insert into public.restaurant_members (restaurant_id, user_id, role)
select new_restaurant.id, users.id, 'owner'
from new_restaurant, auth.users as users
where users.email = 'owner@example.com';
-- It should say 1 row. If it says 0, the email did not match: the restaurant exists without an owner.
