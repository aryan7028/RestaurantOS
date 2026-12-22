"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/auth/actions";
import { removeImage, uploadImage } from "@/features/images/upload";
import { canManage, getMembership } from "@/features/restaurant/queries";
import { validateItem } from "./validate";

const denied = { error: "You are not allowed to change the menu." };

// Every action checks the role here; Row Level Security checks it again in the database.
async function manager() {
  const membership = await getMembership();
  return membership && canManage(membership.role) ? membership : null;
}
const done = (message: string) => {
  revalidatePath("/dashboard/menu");
  return { success: message };
};
const categoryName = (data: FormData) => String(data.get("name") ?? "").trim();

export async function addCategory(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const name = categoryName(data);
  if (name.length < 1 || name.length > 60) return { error: "Category name must be 1 to 60 characters." };
  const { error } = await me.supabase.from("categories").insert({ restaurant_id: me.restaurant.id, name });
  if (error) return { error: error.code === "23505" ? "You already have that category." : "Could not add it." };
  return done("Category added.");
}

export async function renameCategory(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const name = categoryName(data);
  if (name.length < 1 || name.length > 60) return { error: "Category name must be 1 to 60 characters." };
  const { data: rows, error } = await me.supabase.from("categories").update({ name })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id).select("id");
  if (error || rows.length !== 1) return { error: "Could not rename it." };
  return done("Renamed.");
}

export async function deleteCategory(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const { error } = await me.supabase.from("categories").delete()
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id);
  if (error) {
    return { error: error.code === "23503" ? "This category has items (or old removed items), so it cannot be deleted." : "Could not delete it." };
  }
  return done("Deleted.");
}

export async function saveItem(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const result = validateItem(data);
  if ("error" in result) return { error: result.error };
  const item = result.data;
  const itemId = String(data.get("itemId") ?? "") || null;

  const photo = await uploadImage(me.supabase, me.restaurant.id, data.get("photo"));
  if (photo.error) return { error: photo.error };

  let oldPath: string | null = null;
  if (itemId && photo.path) {
    const { data: old } = await me.supabase.from("menu_items").select("image_path").eq("id", itemId).maybeSingle();
    oldPath = old?.image_path ?? null;
  }

  const { error } = await me.supabase.rpc("save_menu_item", {
    p_restaurant_id: me.restaurant.id,
    p_item_id: itemId,
    p_category_id: item.categoryId,
    p_name: item.name,
    p_description: item.description,
    p_food_type: item.foodType,
    p_image_path: photo.path ?? null,
    p_variants: item.variants,
  });
  if (error) {
    await removeImage(me.supabase, photo.path); // do not leave an unused file behind
    return { error: "Could not save the item." };
  }
  await removeImage(me.supabase, oldPath);
  return done(itemId ? "Saved." : "Item added.");
}

// One-tap buttons: sold out / available, and remove.
export async function setAvailability(data: FormData) {
  const me = await manager();
  if (!me) return;
  await me.supabase.from("menu_items").update({ is_available: data.get("available") === "true" })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id);
  revalidatePath("/dashboard/menu");
}

export async function removeItem(data: FormData) {
  const me = await manager();
  if (!me) return;
  // Archived, not deleted, so past orders stay intact.
  await me.supabase.from("menu_items").update({ archived_at: new Date().toISOString() })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id);
  revalidatePath("/dashboard/menu");
}
