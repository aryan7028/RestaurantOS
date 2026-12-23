"use server";

import { refresh } from "next/cache";
import { parseOrder } from "@/features/orders/request";
import { getMembership } from "@/features/restaurant/queries";

export type StaffResult = { orderNumber: number } | { error: string };

const messages: Record<string, string> = {
  table_not_found: "That table is off, or your account cannot order for it.",
  item_unavailable: "Something just sold out. Check the order and send again.",
  price_changed: "A price changed. Check the total and send again.",
};

export async function placeStaffOrder(input: {
  tableId: string;
  key: string;
  items: { variant_id: string; quantity: number }[];
  note: string;
  expectedTotal: number;
}): Promise<StaffResult> {
  const me = await getMembership();
  // Same shape check as customer orders; the database checks the role again.
  const order = parseOrder({ ...input, slug: "staff", token: "staff" });
  if (!me || !order) return { error: "Could not send the order." };

  const { data, error } = await me.supabase.rpc("place_staff_order", {
    p_table_id: String(input.tableId),
    p_key: order.key,
    p_items: order.items,
    p_note: order.note,
    p_expected_total: order.expectedTotal,
  });
  if (error) {
    const known = messages[error.message];
    if (!known) console.error("place_staff_order failed:", error.message);
    refresh();
    return { error: known ?? "Could not send the order. Try again." };
  }
  return { orderNumber: (data as { order_number: number }[])[0].order_number };
}
