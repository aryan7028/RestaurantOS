import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type Category = {
  id: string;
  restaurant_id: string;
  name: string;
  sort_order: number;
  is_active: boolean;
  created_at: string;
};

export type MenuItem = {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  food_type: string;
  image_path: string | null;
  is_available: boolean;
  archived_at: string | null;
  created_at: string;
  item_variants: ItemVariant[];
};

export type ItemVariant = {
  id: string;
  restaurant_id: string;
  menu_item_id: string;
  name: string;
  price_paise: number;
  sort_order: number;
  archived_at: string | null;
};

// Get the logged-in user's restaurant and a Supabase client acting as them.
async function getUserRestaurant() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) throw new Error("Not logged in");

  const { data: membership } = await supabase
    .from("restaurant_members")
    .select("restaurant_id, role")
    .eq("user_id", userId)
    .single();

  if (!membership) throw new Error("No restaurant membership");
  return { supabase, restaurantId: membership.restaurant_id, role: membership.role };
}

// Owner queries: scoped to the current user's restaurant.

export async function getCategories() {
  const { supabase, restaurantId } = await getUserRestaurant();

  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("restaurant_id", restaurantId)
    .order("sort_order", { ascending: true });

  if (error) throw new Error("Could not load categories.");
  return (data ?? []) as Category[];
}

export async function getMenuItems(categoryId?: string) {
  const { supabase, restaurantId } = await getUserRestaurant();

  let query = supabase
    .from("menu_items")
    .select(
      `*,
      item_variants (
        id, restaurant_id, menu_item_id, name, price_paise, sort_order, archived_at
      )`
    )
    .eq("restaurant_id", restaurantId)
    .is("archived_at", null)
    .order("name", { ascending: true });

  if (categoryId) {
    query = query.eq("category_id", categoryId);
  }

  const { data, error } = await query;
  if (error) throw new Error("Could not load menu items.");
  return (data ?? []) as MenuItem[];
}

// Public queries: used by the customer menu page (no login required).

export async function getRestaurantBySlug(slug: string) {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) throw new Error("Restaurant not found.");
  return data;
}

export async function getPublicMenu(slug: string) {
  const supabase = createAdminClient();

  const { data: restaurant, error: rError } = await supabase
    .from("restaurants")
    .select("*")
    .eq("slug", slug)
    .single();

  if (rError || !restaurant) throw new Error("Restaurant not found.");

  const { data: categories, error: cError } = await supabase
    .from("categories")
    .select("*")
    .eq("restaurant_id", restaurant.id)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (cError) throw new Error("Could not load categories.");

  const { data: items, error: iError } = await supabase
    .from("menu_items")
    .select(
      `*,
      item_variants (
        id, restaurant_id, menu_item_id, name, price_paise, sort_order, archived_at
      )`
    )
    .eq("restaurant_id", restaurant.id)
    .is("archived_at", null)
    .eq("is_available", true)
    .order("name", { ascending: true });

  if (iError) throw new Error("Could not load menu items.");

  return {
    restaurant,
    categories: (categories ?? []) as Category[],
    items: (items ?? []) as MenuItem[],
  };
}