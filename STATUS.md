# Status (23 Dec 2026)

## Current milestone: 12 (hardening and pilot): code ready, NOT deployed
Aryan reported the staff ordering screen working (23 Dec).

## Done in milestone 12
Security headers, error screen, a test that nothing is open to logged-out visitors, `npm audit` (0 found),
demo link removed from the home page, `supabase/new-restaurant.sql`, `docs/DEPLOY.md`.

## Not done
- Deployment and pilot (follow `docs/DEPLOY.md`)
- No super-admin or staff-account screen; no category reordering
- No password reset screen (reset from the Supabase dashboard)
- No rate limit beyond 5 waiting orders per table
- No independent security review or load test

## In the assistant's copy (verified 23 Dec)
`npm test` 37/37, lint clean, build succeeds, headers checked. That copy is not a Git repository.

## Exact next steps
1. Extract `restaurantos-milestone-12.zip` over the project, `npm install`, `npm test`
2. Delete `check-login.mjs` from the project root if it is still there
3. Commit, then follow `docs/DEPLOY.md`

## Redesign (started 2026-12-23): direction B "Dining Room"
- Step 1 done: colour tokens (light/dark), fonts, theme toggle, public home page, login page.
- Step 2 done: guest menu at /menu/[slug] (tested against a fake Supabase, not the real one).
- Step 3 done: owner dashboard (shared header in dashboard/layout.tsx; "Today" numbers on /dashboard). Printing not re-tested.
- Step 4 done: kitchen (three columns), staff ordering, error page. Redesign complete; not yet checked on the real database.
- All screens use the `room` CSS class (src/app/globals.css).
- Demo button link and hero photo: src/features/site/config.ts (both empty for now).
