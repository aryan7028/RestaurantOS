import { canManage, getMembership } from "@/features/restaurant/queries";

type Row = {
  id: string;
  name: string;
  menu_items: {
    id: string;
    name: string;
    description: string;
    food_type: string;
    is_available: boolean;
    image_path: string | null;
    archived_at: string | null;
    item_variants: { name: string; price_paise: number; sort_order: number; archived_at: string | null }[];
  }[];
};

export async function getMenu() {
  const me = await getMembership();
  if (!me || !canManage(me.role)) return null;

  const { data, error } = await me.supabase
    .from("categories")
    .select("id, name, menu_items (id, name, description, food_type, is_available, image_path, archived_at, item_variants (name, price_paise, sort_order, archived_at))")
    .eq("restaurant_id", me.restaurant.id)
    .order("sort_order")
    .order("name");
  if (error) throw new Error("Could not load the menu.");

  return (data as unknown as Row[]).map((category) => ({
    id: category.id,
    name: category.name,
    items: category.menu_items
      .filter((item) => !item.archived_at)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        foodType: item.food_type,
        isAvailable: item.is_available,
        imagePath: item.image_path,
        variants: item.item_variants
          .filter((v) => !v.archived_at)
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((v) => ({ name: v.name, pricePaise: v.price_paise })),
      })),
  }));
}
