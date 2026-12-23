import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { logOut } from "@/features/auth/actions";
import { imageUrl } from "@/features/images/upload";
import { getHistory } from "@/features/history/queries";
import { summarise, todayInIndia } from "@/features/history/summary";
import { TodayPanel } from "@/features/history/today-panel";
import { ProfileForm } from "@/features/restaurant/profile-form";
import { canManage, getMembership } from "@/features/restaurant/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p>Loading your restaurant...</p>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  await connection(); // always build this for the current visitor, never in advance
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet. Add your keys to .env.local and restart.</p>;

  const membership = await getMembership();
  const logOutButton = (
    <form action={logOut}>
      <button type="submit" className="min-h-11 underline">Log out</button>
    </form>
  );

  if (membership && !canManage(membership.role)) redirect(membership.role === "waiter" ? "/staff" : "/kitchen"); // staff logins

  if (!membership) {
    return (
      <>
        <p className="mb-4">This account cannot manage a restaurant. Ask your administrator.</p>
        {logOutButton}
      </>
    );
  }

  const { restaurant, role } = membership;
  const today = todayInIndia();
  const week = await getHistory(today);
  const total = summarise((week ?? []).filter((order) => order.date === today));
  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title break-words">{restaurant.name}</h1>
        <p className="mt-2 text-sm text-muted">
          Signed in as {role} · menu address /menu/{restaurant.slug}
        </p>
      </header>
      <TodayPanel title="Served so far today" total={total} />
      <section className="card max-w-xl">
        <h2 className="section-title mb-4">Restaurant profile</h2>
      {[restaurant.logo_path, restaurant.cover_path].some(Boolean) && (
        <div className="mb-4 flex gap-3">
          {[restaurant.logo_path, restaurant.cover_path].map(
            (path) =>
              path && (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={path} src={imageUrl(path)} alt="" className="h-20 rounded-md object-cover" />
              ),
          )}
        </div>
      )}
      <ProfileForm
        initial={{
          name: restaurant.name,
          address: restaurant.address ?? "",
          phone: restaurant.phone ?? "",
          openingHours: restaurant.opening_hours.text ?? "",
          accent: restaurant.theme.accent ?? "#c2500a",
          acceptingOrders: restaurant.accepting_orders,
        }}
      />
      </section>
    </div>
  );
}
