"use client"; // needs the current address to underline the open tab

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/dashboard", name: "Today" },
  { href: "/dashboard/orders", name: "Orders" },
  { href: "/dashboard/menu", name: "Menu" },
  { href: "/dashboard/tables", name: "Tables" },
];

export function DashboardNav() {
  const path = usePathname();
  return (
    <nav aria-label="Dashboard" className="flex gap-6 overflow-x-auto">
      {tabs.map((tab) => {
        const open = tab.href === "/dashboard" ? path === tab.href : path.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={open ? "page" : undefined}
            className={`flex min-h-12 shrink-0 items-center border-b-2 ${open ? "border-accent font-semibold" : "border-transparent text-muted hover:text-fg"}`}
          >
            {tab.name}
          </Link>
        );
      })}
    </nav>
  );
}
