import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { logOut } from "@/features/auth/actions";
import { imageUrl } from "@/features/images/upload";
import { ProfileForm } from "@/features/restaurant/profile-form";
import { canManage, getMembership } from "@/features/restaurant/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-10">
      <Suspense fallback={<p>Loading your restaurant...</p>}>
        <Dashboard />
      </Suspense>
    </main>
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
  return (
    <>
      <header className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{restaurant.name}</h1>
          <p className="text-sm">
            Signed in as {role} · menu address /menu/{restaurant.slug}
          </p>
        </div>
        {logOutButton}
      </header>
      <nav className="mb-8 flex flex-wrap gap-3">
        <Link href="/dashboard/menu" className="button-primary inline-flex items-center">Manage menu</Link>
        <Link href="/dashboard/tables" className="button-primary inline-flex items-center">Tables and QR codes</Link>
        <Link href="/kitchen" className="button-primary inline-flex items-center">Kitchen screen</Link>
        <Link href="/staff" className="button-primary inline-flex items-center">Take an order</Link>
        <Link href="/dashboard/orders" className="button-primary inline-flex items-center">Orders and sales</Link>
      </nav>
      <h2 className="mb-4 text-xl font-bold">Restaurant profile</h2>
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
    </>
  );
}
