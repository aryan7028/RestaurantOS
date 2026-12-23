import Link from "next/link";
import { Suspense } from "react";
import { logOut } from "@/features/auth/actions";
import { DashboardNav } from "@/features/restaurant/dashboard-nav";
import { ThemeToggle } from "@/features/theme/theme-toggle";

// The header shared by every dashboard page. It is only navigation:
// each page still checks on the server who is allowed to see its data.
export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="room print:bg-white">
      <header className="border-b border-line print:hidden">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
            <Link href="/dashboard" className="mr-auto font-serif text-2xl">RestaurantOS</Link>
            <Link href="/staff" className="flex min-h-11 items-center text-sm">Take an order</Link>
            <Link href="/kitchen" className="flex min-h-11 items-center text-sm">Kitchen screen</Link>
            <ThemeToggle />
            <form action={logOut}>
              <button type="submit" className="min-h-11 cursor-pointer text-sm underline">Log out</button>
            </form>
          </div>
          <Suspense fallback={<div className="min-h-12" />}>
            <DashboardNav />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 print:max-w-none print:p-0">{children}</main>
    </div>
  );
}
