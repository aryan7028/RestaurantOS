"use server";

import { getMembership } from "@/features/restaurant/queries";
import { getOpenOrders } from "./queries";
import { canMove } from "./status";

// The screen calls this every few seconds.
export async function loadOrders() {
  return getOpenOrders();
}

export async function moveOrder(id: string, from: string, to: string) {
  const me = await getMembership();
  if (!me || !canMove(from, to)) return { error: "That change is not allowed." };

  // "from" must still match, so two screens cannot act on the same order twice.
  const { data, error } = await me.supabase
    .from("orders")
    .update({ status: to })
    .eq("id", String(id))
    .eq("restaurant_id", me.restaurant.id)
    .eq("status", from)
    .select("id");
  if (error) return { error: "Could not update the order. Try again." };
  return data.length === 1 ? {} : { error: "That order was already changed." };
}
