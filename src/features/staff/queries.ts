import "server-only";
import { imageUrl } from "@/features/images/upload";
import { toMenu, type CategoryRow } from "@/features/menu/shape";
import { getMembership } from "@/features/restaurant/queries";

// Menu and tables for taking an order. Runs as the logged-in person, so RLS applies.
export async function getStaffMenu() {
  const me = await getMembership();
  if (!me || me.role === "kitchen") return null;

  const [categories, tables] = await Promise.all([
    me.supabase
      .from("categories")
      .select("id, name, menu_items (id, name, description, food_type, is_available, image_path, archived_at, item_variants (id, name, price_paise, sort_order, archived_at))")
      .eq("restaurant_id", me.restaurant.id)
      .eq("is_active", true)
      .order("sort_order")
      .order("name"),
    me.supabase.from("dining_tables").select("id, label").eq("restaurant_id", me.restaurant.id).eq("is_active", true),
  ]);
  if (categories.error || tables.error) throw new Error("Could not load the menu.");

  return {
    restaurantId: me.restaurant.id,
    categories: toMenu(categories.data as unknown as CategoryRow[], imageUrl),
    tables: (tables.data as { id: string; label: string }[]).sort((a, b) => a.label.localeCompare(b.label, "en", { numeric: true })),
  };
}
