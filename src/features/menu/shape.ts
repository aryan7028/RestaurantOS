import type { MenuCategory, MenuItem } from "./types";

export type CategoryRow = {
  id: string;
  name: string;
  menu_items: {
    id: string;
    name: string;
    description: string;
    food_type: MenuItem["foodType"];
    is_available: boolean;
    image_path: string | null;
    archived_at: string | null;
    item_variants: { id: string; name: string; price_paise: number; sort_order: number; archived_at: string | null }[];
  }[];
};

// Database rows -> what the customer sees. Removed items, removed prices and empty categories are left out.
export function toMenu(rows: CategoryRow[], imageUrl: (path: string) => string): MenuCategory[] {
  return rows
    .map((category) => ({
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
          imageUrl: item.image_path ? imageUrl(item.image_path) : null,
          variants: item.item_variants
            .filter((v) => !v.archived_at)
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((v) => ({ id: v.id, name: v.name, pricePaise: v.price_paise })),
        }))
        .filter((item) => item.variants.length > 0),
    }))
    .filter((category) => category.items.length > 0);
}
