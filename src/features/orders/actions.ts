"use server";

import { refresh } from "next/cache";
import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";
import { parseOrder } from "./request";

export type OrderResult = { orderNumber: number; totalPaise: number } | { error: string };

const messages: Record<string, string> = {
  table_not_found: "This table's code is not working. Please tell the staff.",
  not_accepting: "The restaurant is not taking orders right now.",
  item_unavailable: "Something on your slip just sold out. Check your slip and send again.",
  price_changed: "A price changed. Check the new total and send again.",
  too_many_orders: "Several orders from this table are still waiting. Please ask the staff.",
};

// Customers are not logged in, so treat every argument as untrusted.
export async function placeOrder(input: unknown): Promise<OrderResult> {
  const order = parseOrder(input);
  if (!order || !isAdminConfigured) return { error: "Could not send the order. Please tell the staff." };

  const { data, error } = await createAdminClient().rpc("place_order", {
    p_slug: order.slug,
    p_token: order.token,
    p_key: order.key,
    p_items: order.items,
    p_note: order.note,
    p_expected_total: order.expectedTotal,
  });
  if (error) {
    const known = messages[error.message];
    if (!known) console.error("place_order failed:", error.message);
    refresh(); // show current prices and sold-out items
    return { error: known ?? "Could not send the order. Please tell the staff." };
  }
  const saved = (data as { order_number: number; total_paise: number }[])[0];
  return { orderNumber: saved.order_number, totalPaise: saved.total_paise };
}
