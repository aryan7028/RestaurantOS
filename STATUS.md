# Status (23 Dec 2026)

## Current milestone: 8 (order placement), code finished, not yet installed
The handoff was requested at milestone 6. Since then 7 was delivered and reported passing, and 8 was built.

## Implemented
- Owner login and restaurant profile, logo and cover
- Menu management with Half/Full prices, photos, sold out, remove
- Tables, QR codes, download and print
- Customer menu with table recognition and cart
- Send order: saved in the database with server-side prices, order number shown to the customer

## Incomplete
- `/kitchen` is still MOCK data and has no login, so **no app screen shows real orders**.
  See them in Supabase > Table Editor > orders.
- No live updates, customer status page, order history or overview
- No staff ordering screen, super-admin screen, or screen for adding staff accounts
- No category reordering
- Not deployed; QR codes must not be printed until SITE_URL is the published address

Note for testing: until the kitchen screen exists, orders stay "new", so the 6th order from one table within
10 minutes is refused. That is the flood limit working.

## On Aryan's computer (the assistant cannot see it; only what he reported)
| Question | Answer |
|---|---|
| Latest ZIP (milestone 8) extracted | No |
| Milestone 7 extracted, `npm install`, dev server | Implied by "all passed"; not listed individually |
| 19 tests (milestone 6) | Implied by "all passed"; later milestones have 22 (M7) and 29 (M8) |
| Git commits | Unknown. Run `git status` and `git log --oneline` |

## In the assistant's copy (verified 23 Dec)
`npm test` 29/29, `npm run lint` clean, `npm run build` succeeds, order flow run in a browser against a fake
Supabase. That copy is not a Git repository, so there is no Git history to report from it.

## Exact next steps
1. `git status` (commit milestone 7 first if it is not committed)
2. Extract `restaurantos-milestone-8.zip` over the project folder (`.env.local` is not in the ZIP)
3. `npm install`
4. In the Supabase SQL Editor run only `supabase/migrations/0005_place_order.sql`
5. `npm test` (expect 29 passing)
6. `npm run check` (expect "All checks passed.")
7. `npm run dev`, open a table's "Opens:" address, add an item, press SEND ORDER
8. Check the order in Table Editor > orders and order_items
9. `git add .` then `git commit -m "Milestone 8: order placement"`
10. Next: milestone 9, the kitchen display with login
