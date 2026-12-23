# RestaurantOS handoff (written 23 Dec 2026)

## Product decisions
1. The platform owner creates restaurant accounts; no open signup.
2. The kitchen accepts or rejects each new order.
3. Customers pay at the counter. No billing, payments or inventory in the first version.
4. A very basic staff ordering screen comes before the pilot.
5. No customer names or phone numbers in the first version.
6. Design direction A, "Order slip", chosen over "Painted signboard" and "Photo counter".
7. Before building much more, talk to 5-10 owners (milestone 0). No record that this has happened.

## Milestones
| # | Milestone | Built | Confirmed on the real setup |
|---|---|---|---|
| 1 | Project setup | yes | yes |
| 2 | Design and mock screens | yes | design approved |
| 3 | Database and RLS | yes | yes ("All okay till now") |
| 4 | Owner login and profile | yes | yes ("login is working") |
| 5 | Menu: categories, items, prices, photos, logo/cover | yes | "all passed" (23 Dec) |
| 6 | Tables and QR codes | yes | "all passed" (23 Dec) |
| 7 | Live customer menu and cart | yes | "all passed" (23 Dec) |
| 8 | Order placement | yes | reported "Done" (23 Dec), results not listed |
| 9 | Kitchen display (with login) | yes | "Everything Works" (23 Dec) |
| 10 | Live updates and customer order status | yes | "ALL WORKS" (23 Dec) |
| 11 | Order history and overview | yes | reported "Next" (23 Dec), results not listed |
| + | Staff ordering screen | yes | "everything worked" (23 Dec) |
| 12 | Hardening and pilot | hardening and guide yes; NOT deployed | no |

"all passed" was a short reply to the request to run the milestone 5-7 checks. Individual results were not listed.

## Technical choices, and why
- **One app, feature folders:** easiest for one beginner to run and debug.
- **Integer paise:** no rounding errors with money.
- **Prices only in item_variants:** one place to read a price; "Half/Full" needs no special case.
- **Archive instead of delete** (items, prices): old orders keep working.
- **Composite foreign keys with restaurant_id:** the database itself blocks cross-restaurant links.
- **Customers have no database access:** the server reads the menu with the secret key and filters strictly.
- **place_order in the database:** one transaction; checks table, availability and limits; reads prices itself;
  the browser's total is used only to refuse the order if prices changed.
- **Idempotency key:** retrying the same slip returns the same order. The key is made with
  `crypto.getRandomValues` because `crypto.randomUUID` fails on plain http.
- **Sales = served orders only.** It is not a record of money received.
- **Staff orders** ignore the customer flood limit and the "accepting orders" switch.
- **Flood limit:** at most 5 orders still "new" per table in 10 minutes.
- **Photos shrunk in the browser** (max 1000px JPEG) before upload.
- **QR codes made on the server** as SVG. A new code replaces the table token.
- **Cart in sessionStorage** per restaurant and table; holds only variant IDs and quantities.
- **Fonts self-hosted** with @fontsource (Google Fonts was blocked while building).

## Things to avoid changing
- Migrations already run (0001-0007).
- `anon` having no table access; no insert policy on orders and order_items.
- `place_order` being executable only by `service_role`.
- The restaurant filter on every query that uses the admin client.
- `admin.ts` staying server-only; no `NEXT_PUBLIC_` on the secret key.
- Copying names and prices into order_items.
- The order confirmation not claiming the kitchen has accepted the order.
- Status changes matching the old status, so two screens cannot act on one order twice.

## How it was tested
Supabase Realtime (instant kitchen updates) has had NO automated test; only the backup polling has.
Database rules and `place_order`: PGlite with a stand-in for Supabase. Screens: a browser against a fake
Supabase server. Neither is a substitute for the real project; `npm run check` covers part of that gap.
Photo storage rules and concurrent ordering have no real-server automated test.

## Not carried over to a new account
The planning document and the three design mock-ups live in the old Claude account. The plan is in
`docs/PLAN.md`; the chosen design is described in `CLAUDE.md`.
