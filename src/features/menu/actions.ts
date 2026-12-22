"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/auth/actions";
import { getMembership } from "@/features/restaurant/queries";
import { validateCategory } from "./validate";
import { validateMenuItem } from "./validate";
import { validateItemVariant } from "./validate";

// ---------- Categories ----------

export async function createCategory(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateCategory(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const { error } = await membership.supabase
    .from("categories")
    .insert({
      restaurant_id: membership.restaurant.id,
      name: data.name,
      sort_order: data.sortOrder,
      is_active: true,
    });

  if (error) return { error: "Could not create category." };

  revalidatePath("/dashboard/menu");
  return { success: "Category created." };
}

export async function updateCategory(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateCategory(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  if (!categoryId) return { error: "Category ID is required." };

  const { error } = await membership.supabase
    .from("categories")
    .update({ name: data.name, sort_order: data.sortOrder })
    .eq("id", categoryId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not update category." };

  revalidatePath("/dashboard/menu");
  return { success: "Category saved." };
}

export async function deleteCategory(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const categoryId = String(formData.get("categoryId") ?? "").trim();
  if (!categoryId) return { error: "Category ID is required." };

  const { error } = await membership.supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not delete category." };

  revalidatePath("/dashboard/menu");
  return { success: "Category deleted." };
}

// ---------- Menu items ----------

export async function createMenuItem(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateMenuItem(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const { error } = await membership.supabase
    .from("menu_items")
    .insert({
      restaurant_id: membership.restaurant.id,
      category_id: data.categoryId,
      name: data.name,
      description: data.description,
      food_type: data.foodType,
      is_available: data.isAvailable,
      archived_at: null,
    });

  if (error) return { error: "Could not create menu item." };

  revalidatePath("/dashboard/menu");
  return { success: "Menu item created." };
}

export async function updateMenuItem(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateMenuItem(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const itemId = String(formData.get("itemId") ?? "").trim();
  if (!itemId) return { error: "Item ID is required." };

  const { error } = await membership.supabase
    .from("menu_items")
    .update({
      category_id: data.categoryId,
      name: data.name,
      description: data.description,
      food_type: data.foodType,
      is_available: data.isAvailable,
    })
    .eq("id", itemId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not update menu item." };

  revalidatePath("/dashboard/menu");
  return { success: "Menu item saved." };
}

export async function archiveMenuItem(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const itemId = String(formData.get("itemId") ?? "").trim();
  if (!itemId) return { error: "Item ID is required." };

  const { error } = await membership.supabase
    .from("menu_items")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", itemId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not archive menu item." };

  revalidatePath("/dashboard/menu");
  return { success: "Menu item archived." };
}

// ---------- Item variants ----------

export async function createItemVariant(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateItemVariant(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const { error } = await membership.supabase
    .from("item_variants")
    .insert({
      restaurant_id: membership.restaurant.id,
      menu_item_id: data.menuItemId,
      name: data.name,
      price_paise: data.pricePaise,
      sort_order: data.sortOrder,
      archived_at: null,
    });

  if (error) return { error: "Could not create variant." };

  revalidatePath("/dashboard/menu");
  return { success: "Variant created." };
}

export async function updateItemVariant(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const result = validateItemVariant(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const variantId = String(formData.get("variantId") ?? "").trim();
  if (!variantId) return { error: "Variant ID is required." };

  const { error } = await membership.supabase
    .from("item_variants")
    .update({
      name: data.name,
      price_paise: data.pricePaise,
      sort_order: data.sortOrder,
    })
    .eq("id", variantId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not update variant." };

  revalidatePath("/dashboard/menu");
  return { success: "Variant saved." };
}

export async function archiveItemVariant(
  _previous: FormState,
  formData: FormData
): Promise<FormState> {
  const membership = await getMembership();
  if (!membership) return { error: "No restaurant membership." };

  const variantId = String(formData.get("variantId") ?? "").trim();
  if (!variantId) return { error: "Variant ID is required." };

  const { error } = await membership.supabase
    .from("item_variants")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", variantId)
    .eq("restaurant_id", membership.restaurant.id);

  if (error) return { error: "Could not archive variant." };

  revalidatePath("/dashboard/menu");
  return { success: "Variant archived." };
}