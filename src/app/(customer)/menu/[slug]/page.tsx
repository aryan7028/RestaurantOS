import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { MenuScreen } from "@/features/menu/menu-screen";
import { getPublicMenu } from "@/features/menu/queries";
import { isAdminConfigured } from "@/lib/supabase/admin";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string | string[] }> };

export default function MenuPage(props: Props) {
  return (
    <Suspense fallback={<p className="room p-6 text-center">Loading the menu...</p>}>
      <Menu {...props} />
    </Suspense>
  );
}

async function Menu({ params, searchParams }: Props) {
  await connection(); // prices and sold-out items must be current
  if (!isAdminConfigured) return <p className="room p-6 text-center">The menu is not set up yet.</p>;

  const { slug } = await params;
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  const menu = await getPublicMenu(slug, token);
  if (!menu) notFound();

  return <MenuScreen menu={menu} slug={slug} token={token} />;
}
