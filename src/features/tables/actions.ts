"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/features/auth/actions";
import { canManage, getMembership } from "@/features/restaurant/queries";
import { tableLabels, validateLabel } from "./validate";

const denied = { error: "You are not allowed to change tables." };

// Role is checked here; Row Level Security checks it again in the database.
async function manager() {
  const membership = await getMembership();
  return membership && canManage(membership.role) ? membership : null;
}
const refresh = () => revalidatePath("/dashboard/tables", "layout");

export async function addTable(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const result = validateLabel(data.get("label"));
  if ("error" in result) return { error: result.error };
  const { error } = await me.supabase.from("dining_tables").insert({ restaurant_id: me.restaurant.id, label: result.label });
  if (error) return { error: error.code === "23505" ? "You already have that table." : "Could not add it." };
  refresh();
  return { success: "Table added." };
}

export async function addManyTables(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const result = tableLabels(data.get("count"));
  if ("error" in result) return { error: result.error };
  const rows = result.labels.map((label) => ({ restaurant_id: me.restaurant.id, label }));
  // Tables that already exist are skipped, so their printed codes keep working.
  const { error } = await me.supabase.from("dining_tables")
    .upsert(rows, { onConflict: "restaurant_id,label", ignoreDuplicates: true });
  if (error) return { error: "Could not add the tables." };
  refresh();
  return { success: "Tables added." };
}

export async function renameTable(_state: FormState, data: FormData): Promise<FormState> {
  const me = await manager();
  if (!me) return denied;
  const result = validateLabel(data.get("label"));
  if ("error" in result) return { error: result.error };
  const { data: rows, error } = await me.supabase.from("dining_tables").update({ label: result.label })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id).select("id");
  if (error?.code === "23505") return { error: "You already have that table." };
  if (error || rows.length !== 1) return { error: "Could not rename it." };
  refresh();
  return { success: "Renamed. Print its code again so the name on the card matches." };
}

// Off = the table's code stops taking orders, but old orders keep their table.
export async function setTableActive(data: FormData) {
  const me = await manager();
  if (!me) return;
  await me.supabase.from("dining_tables").update({ is_active: data.get("active") === "true" })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id);
  refresh();
}

// A new secret token: the old printed code stops working.
export async function replaceCode(data: FormData) {
  const me = await manager();
  if (!me) return;
  await me.supabase.from("dining_tables").update({ qr_token: crypto.randomUUID().replaceAll("-", "") })
    .eq("id", String(data.get("id"))).eq("restaurant_id", me.restaurant.id);
  refresh();
}
