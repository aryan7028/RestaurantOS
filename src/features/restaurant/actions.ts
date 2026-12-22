"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/auth/actions";
import { removeImage, uploadImage } from "@/features/images/upload";
import { canManage, getMembership } from "./queries";
import { validateProfile } from "./validate";

export async function updateRestaurant(_previous: FormState, formData: FormData): Promise<FormState> {
  // The restaurant comes from the login, never from the form.
  const membership = await getMembership();
  if (!membership || !canManage(membership.role)) return { error: "You are not allowed to change this." };

  const result = validateProfile(formData);
  if ("error" in result) return { error: result.error };
  const { data } = result;

  const { supabase, restaurant } = membership;
  const logo = await uploadImage(supabase, restaurant.id, formData.get("logo"));
  if (logo.error) return { error: logo.error };
  const cover = await uploadImage(supabase, restaurant.id, formData.get("cover"));
  if (cover.error) {
    await removeImage(supabase, logo.path);
    return { error: cover.error };
  }

  const { data: rows, error } = await membership.supabase
    .from("restaurants")
    .update({
      name: data.name,
      address: data.address,
      phone: data.phone,
      opening_hours: { text: data.openingHours },
      theme: { accent: data.accent },
      accepting_orders: data.acceptingOrders,
      ...(logo.path && { logo_path: logo.path }),
      ...(cover.path && { cover_path: cover.path }),
    })
    .eq("id", membership.restaurant.id)
    .select("id");
  if (error || rows.length !== 1) {
    await removeImage(supabase, logo.path);
    await removeImage(supabase, cover.path);
    return { error: "Could not save. Try again." };
  }
  if (logo.path) await removeImage(supabase, restaurant.logo_path);
  if (cover.path) await removeImage(supabase, restaurant.cover_path);

  revalidatePath("/dashboard");
  return { success: "Saved." };
}
