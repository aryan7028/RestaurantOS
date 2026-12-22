import { canManage, getMembership } from "@/features/restaurant/queries";
import { qrDataUrl, tableUrl } from "./qr";

// Where the app is published. Set SITE_URL in .env.local (or on Vercel) before printing.
export const siteUrl = () => process.env.SITE_URL || "http://localhost:3000";

export async function getTables() {
  const me = await getMembership();
  if (!me || !canManage(me.role)) return null;

  const { data, error } = await me.supabase
    .from("dining_tables")
    .select("id, label, qr_token, is_active")
    .eq("restaurant_id", me.restaurant.id);
  if (error) throw new Error("Could not load your tables.");

  const tables = data
    .sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true }))
    .map((t) => {
      const url = tableUrl(siteUrl(), me.restaurant.slug, t.qr_token);
      return { id: t.id as string, label: t.label as string, isActive: t.is_active as boolean, url, qr: qrDataUrl(url) };
    });
  return { restaurantName: me.restaurant.name, tables };
}
