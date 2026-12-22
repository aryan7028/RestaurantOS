# RestaurantOS plan (approved 22 Dec 2026)

Multi-restaurant QR ordering and kitchen display. One Next.js app (modular monolith) + Supabase.

## Decisions
1. The platform owner creates restaurant accounts at first; no open signup.
2. The kitchen accepts or rejects each new order.
3. Customers pay at the counter for now.
4. A very basic staff ordering screen comes before the pilot.
5. No customer names or phone numbers in the first version.

## Data rules
- Every restaurant-owned row has restaurant_id, protected by Row Level Security.
- Links between rows must also check restaurant_id.
- Money is stored as whole paise. Menu items are archived, not deleted.
- order_items keeps the name and price as they were when ordered.
- The browser sends only item IDs, quantities and notes; the server calculates prices.
- Customers get no direct database access; a server-called database function places orders.

## Tables
Prices live only in item_variants. SQL is in supabase/migrations; test with `npm run test:db`.
restaurants, profiles, restaurant_members, platform_admins, categories, menu_items,
item_variants, dining_tables, orders, order_items, order_status_events, order_counters

## Roles
owner, manager, kitchen, waiter (per restaurant); super admin (separate)

## Order status
new -> preparing -> ready -> served, or cancelled

## Milestones
0 talk to owners; 1 setup; 2 design and mock screens; 3 database and RLS;
4 owner login and profile; 5 menu; 6 tables and QR; 7 customer menu and cart;
8 order placement; 9 kitchen; 10 live updates; 11 history; 12 hardening and pilot
