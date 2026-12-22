import "server-only";
import { imageUrl } from "@/features/images/upload";
import { createAdminClient } from "@/lib/supabase/admin";
import { toMenu, type CategoryRow } from "./shape";

// Everything a visitor to /menu/[slug] is allowed to see, and nothing more.
export async function getPublicMenu(slug: string, token: string) {
  const db = createAdminClient();

  const { data: restaurant, error } = await db
    .from("restaurants")
    .select("id, name, logo_path, cover_path, theme, accepting_orders")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();
  if (error) {
  console.error("RESTAURANT QUERY FAILED:", {
    message: error.message,
    code: error.code,
    details: error.details,
    hint: error.hint,
  });

  throw new Error(`Could not load menu: ${error.message}`);
}
  if (!restaurant) return null;

  const [categories, table] = await Promise.all([
    db
      .from("categories")
      .select("id, name, menu_items (id, name, description, food_type, is_available, image_path, archived_at, item_variants (id, name, price_paise, sort_order, archived_at))")
      .eq("restaurant_id", restaurant.id)
      .eq("is_active", true)
      .order("sort_order")
      .order("name"),
    // The token only counts if it belongs to THIS restaurant and the table is on.
    token
      ? db.from("dining_tables").select("label").eq("restaurant_id", restaurant.id).eq("qr_token", token).eq("is_active", true).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (categories.error || table.error) throw new Error("Could not load the menu.");

  const accent = (restaurant.theme as { accent?: string }).accent ?? "";
  return {
    name: restaurant.name as string,
    logoUrl: restaurant.logo_path ? imageUrl(restaurant.logo_path) : null,
    coverUrl: restaurant.cover_path ? imageUrl(restaurant.cover_path) : null,
    accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : "#161616",
    acceptingOrders: restaurant.accepting_orders as boolean,
    tableLabel: (table.data?.label as string | undefined) ?? null,
    categories: toMenu(categories.data as unknown as CategoryRow[], imageUrl),
  };
}
export type PublicMenu = NonNullable<Awaited<ReturnType<typeof getPublicMenu>>>;
