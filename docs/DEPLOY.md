# Putting RestaurantOS online

## 1. Before you start
- All checks pass on your computer: `npm test`, `npm run lint`, `npm run build`.
- Make a **second Supabase project** for real restaurants. Keep the current one for practice.
  Choose a region in India (Mumbai) if offered.

## 2. Set up the real database
In the new project's SQL Editor run, in order, `supabase/migrations/0001` to `0007`.
Do NOT run `seed.sql` (it is sample data). Then:
- Authentication settings: turn **off** new user signups.
- Run `supabase/new-restaurant.sql` after adding the owner's login.
- Run `supabase/check.sql`: every table needs `rls_on = true`, `anon_can_read = false`.

## 3. Put the code on GitHub (private repository)
    git status                      # .env.local must NOT be listed
    git log --all --oneline -- .env.local    # must print nothing
    git add .
    git commit -m "Milestone 12: ready to deploy"
Create an empty **private** repository on github.com, then:

    git branch -M main
    git remote add origin https://github.com/YOUR-NAME/restaurantos.git
    git push -u origin main

## 4. Deploy on Vercel
1. vercel.com > Add New > Project > import the repository.
2. Add environment variables with the **real** project's values:
   `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SITE_URL`.
3. Set the function region to Mumbai (bom1) in the project settings.
4. Deploy. Copy the address Vercel gives you, set it as `SITE_URL`, and **redeploy**.

## 5. Check the live app (on a phone using mobile data, not your Wi-Fi)
- Log in, add the menu and tables.
- Open Tables: the red "do not print" warning must be gone.
- Print ONE code, scan it, order. It must appear on the kitchen screen and beep.
- Accept, ready, served. The phone must follow each step. Check Orders and sales.
- Only then print all the codes.

## Costs and limits
- Vercel's free plan is for non-commercial use. A paying restaurant needs a paid plan.
- Free Supabase projects pause after inactivity and have no automatic backups.
- A custom domain is worth buying BEFORE printing codes: changing the address means reprinting.

## Pilot checklist (one restaurant, one week)
- [ ] Owner agrees it is a trial; paper KOTs stay ready as a fallback
- [ ] Kitchen tablet on charger, sound on, its own kitchen login
- [ ] Staff practised: accept, reject, ready, served, and taking an order
- [ ] Someone checks each evening: served total against the counter
- [ ] Note every problem with time and table number
- [ ] Success: a full week with no lost order
