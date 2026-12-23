@AGENTS.md
@docs/PLAN.md

# RestaurantOS (temporary name)

Multi-restaurant QR ordering and kitchen display, to be sold to restaurants and cafés in Nagpur.
Read STATUS.md for where we are and HANDOFF.md for why things are the way they are.

## How to work with me
- I am a beginner (HTML/CSS, learning JavaScript and React). Explain decisions in plain language.
- Small milestones, one module at a time. Never generate the whole app at once. Wait for my approval before the next one.
- Before moving on, the current milestone must pass its checks and be committed.
- List every file you create or change, say how the parts talk to each other, and give me the commands to run.
- Be honest and push back on bad decisions. Do not just agree.
- Never claim something works if it is faked. Label mock data clearly.
- Avoid new dependencies unless you explain why they are needed.

## Security rules (never break these)
- Never put secret keys in frontend code. Never weaken database security to make development easier.
- Use Row Level Security and server-side authorization. Hiding a button or page is not security.
- Order creation is validated on the server. Never trust prices, restaurant IDs, table IDs or item details from the browser.
- Order items keep a copy of the item name and price from the time of the order.
- A restaurant must never see another restaurant's private data.
- A restaurant owner must never reach platform administration without its own authorization.

## Tech stack
Next.js 16.5.3 (App Router), React 19.3, TypeScript, Tailwind CSS 4, Supabase (Auth, Postgres, Storage),
`@supabase/ssr`, `@supabase/supabase-js`, `qrcode-generator`, `@fontsource` fonts.
Tests: `node --test` (Node 22+) and PGlite (a small in-memory Postgres). Planned hosting: Vercel.

Next.js 16 specifics used here: `cacheComponents: true` (read request data inside `<Suspense>`, call
`connection()` for per-visit data), and Middleware is now `src/proxy.ts`.

## Architecture
One Next.js app (modular monolith). Routes are in `src/app`, logic is in `src/features/<name>`, shared code in `src/lib`.

| Path | Screen | State |
|---|---|---|
| `/` | home | simple links |
| `/login` | owner login | real |
| `/dashboard` | restaurant profile | real |
| `/dashboard/menu` | categories, items, prices, photos | real |
| `/dashboard/tables`, `/dashboard/tables/print` | tables and QR codes | real |
| `/dashboard/orders` | daily totals and order history (owner, manager) | real |
| `/menu/[slug]?t=<table token>` | customer menu, cart, send order | real |
| `/staff` | waiter/owner takes an order for a table | real, login required |
| `/kitchen` | kitchen display (Realtime, 15s backup check, sound) | real, login required |

Data flow:
- Dashboard: browser form -> server action -> role check -> Supabase as the logged-in user (RLS applies).
- Customer: page on the server -> `src/lib/supabase/admin.ts` (secret key, SKIPS RLS) -> only public columns, always filtered by restaurant.
- Kitchen: `kitchen-board.tsx` -> `kitchen-actions.ts` -> `queries.ts` as the logged-in user (RLS applies).
- Live updates: the kitchen subscribes with `lib/supabase/browser.ts` (RLS applies). Customers poll every 8s using the order's secret `public_token`.
- Ordering: `features/orders/actions.ts` -> `request.ts` (shape check) -> database function `place_order` (all real checks).

## Coding conventions
- Money is integer paise. Parse and format with `src/lib/money`.
- Server actions return `FormState` (`{ error? , success? }`) and check the role themselves.
- The restaurant ID comes from the login (`getMembership`), never from a form.
- Forms use `useKeptForm` (keeps typed values on errors, shrinks photos).
- Files that must never reach the browser start with `import "server-only"`.
- Test files import source with the `.ts` extension. Pure logic that is tested must not import `@/` paths at runtime.
- Comments explain why. Keep code simple and readable.
- Commit messages look like "Milestone 7: live customer menu and cart".

## Database
Migrations in `supabase/migrations`, run once each, in number order, in the Supabase SQL Editor.
**Never edit a migration that has been run. Add a new numbered file.**

- 0001 tables, 0002 security (RLS), 0003 profile size limits, 0004 image storage and `save_menu_item`, 0005 `place_order`, 0006 Realtime on orders, 0007 staff orders (shared `private.save_order`)
- `seed.sql` sample data (development only), `make-owner.sql`, `make-kitchen.sql`, `make-waiter.sql`, `check.sql`

| Table | Holds |
|---|---|
| restaurants | name, unique slug, logo/cover, address, phone, hours, theme, accepting_orders, is_active |
| profiles | one per login (created by trigger) |
| restaurant_members | restaurant + user + role (owner, manager, kitchen, waiter) |
| platform_admins | super admins (no screen yet) |
| categories | menu sections, sort_order, is_active |
| menu_items | name, description, veg/non_veg/egg, photo, is_available, archived_at. No price column |
| item_variants | prices: one unnamed, or Half/Full. Retired by archived_at |
| dining_tables | label, secret qr_token, is_active |
| orders | table, Indian business date, daily order_number, status, total, note, public_token, idempotency_key |
| order_items | copied item name, variant name, unit price, quantity |
| order_status_events | who changed status, when |
| order_counters | daily numbering |

Links between restaurant-owned rows include restaurant_id (composite foreign keys).
Order status: new -> preparing -> ready -> served; new or preparing -> cancelled. A trigger enforces this.

## Authentication
Supabase email and password. Public signup should be OFF; the platform owner creates accounts and links
them with `make-owner.sql`. `src/proxy.ts` redirects logged-out visitors from `/dashboard` and `/kitchen` (convenience only).
One restaurant per user for now.

## RLS policies
RLS is on for all 12 tables. `anon` (not logged in) has no access to any of them.
`service_role` (secret key) has full access and skips RLS.

| Data | Read | Write (logged-in users) |
|---|---|---|
| restaurants | all members | owner, manager (chosen columns only) |
| profiles | self | self (full_name) |
| restaurant_members | self; owner sees their restaurant's | none (server or SQL only) |
| categories, menu_items, item_variants, dining_tables | all members | owner, manager; only categories can be deleted |
| orders | owner, manager, waiter: all; kitchen: today and yesterday | status only, any member. No insert policy |
| order_items | whoever can see the order | none |
| order_status_events | owner, manager | trigger only |
| order_counters | none | none |
| storage `menu-images` | public URLs; listing by owner, manager | owner, manager, only in their restaurant's folder |

`save_menu_item` runs as the user (security invoker). `place_order` is security definer and only
`service_role` may execute it.
`place_staff_order` (security definer) is for logged-in owner, manager or waiter. Both use
`private.save_order`, which no user can call.

## Environment variables (names only; values live in `.env.local`, never in Git)
- `NEXT_PUBLIC_SUPABASE_URL` (safe for browsers)
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (safe for browsers)
- `SUPABASE_SECRET_KEY` (SECRET, server only; used by the customer menu, ordering and `npm run check`)
- `SITE_URL` (address written inside QR codes; defaults to http://localhost:3000)

## Commands
    npm install        # after getting new code
    npm run dev        # http://localhost:3000
    npm test           # unit and database tests
    npm run test:db    # database tests only
    npm run check      # read-only check of the real Supabase project (needs .env.local)
    npm run lint
    npm run build
    npm start          # production mode, after build

## Design
"Dining Room" (chosen 2026-12-23): warm cream and deep green, light and dark themes, Instrument Serif
headings with Instrument Sans text, round buttons, thin lines, touch targets 44px or more.
Every screen uses the `room` class; tokens and shared classes are in `src/app/globals.css`.
Motion is for the public website only and respects reduced motion. Website settings: `src/features/site/config.ts`.
