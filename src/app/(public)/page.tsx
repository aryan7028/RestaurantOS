import Link from "next/link";

const screens = [
  { href: "/menu/demo-cafe", name: "Customer menu" },
  { href: "/login", name: "Owner login" },
  { href: "/kitchen", name: "Kitchen display" },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <h1 className="text-4xl font-bold">RestaurantOS</h1>
      <p className="mt-3 text-lg">Project setup is working. The menu and kitchen use sample data. Owner login and profile use your Supabase project.</p>
      <ul className="mt-8 space-y-3">
        {screens.map((screen) => (
          <li key={screen.href}>
            <Link href={screen.href} className="block rounded-lg border border-ink/20 px-4 py-3 font-semibold hover:border-brand">
              {screen.name}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
