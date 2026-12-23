# RestaurantOS

## Run it
1. Install Node.js 22 or newer (LTS) from https://nodejs.org
2. In this folder:

       npm install
       npm run dev

3. Open http://localhost:3000 . Press Ctrl+C to stop.

## Check it
    npm run lint
    npm run build

## Database
Test the security rules on your computer (no Supabase account needed):

    npm run test:db

Set up your **development** Supabase project, in the SQL Editor, in this order:

1. `supabase/migrations/0001_tables.sql`
2. `supabase/migrations/0002_security.sql`
3. `supabase/seed.sql` (sample data, never on a live project)
4. `supabase/check.sql` to confirm every table is protected

Then turn public signups off in Authentication settings, add a user, and run `supabase/make-owner.sql`.
Never edit a migration you have already run. Add a new numbered file instead.

Later milestones add migration files. Run each new one once, in number order.

To put the app online, follow `docs/DEPLOY.md`.
