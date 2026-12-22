"use server";

import { createAdminClient, isAdminConfigured } from "@/lib/supabase/admin";

export type OrderRequest = {
  slug: string;
  token: string;
  items: { variant_id: string; quantity: number }[];
  note: string;
  expectedTotal: number;
  key: string;
};
export type OrderResult = { number: number } | { error: string; reload?: boolean };

const messages: Record<string, string> = {
  closed: "This table cannot take orders right now. Please tell the staff.",
  unavailable: "Something in your slip is no longer available. Check it and send again.",
  price_changed: "A price has changed. Check the new total and send again.",
};

// Anyone can call this, so the database function checks everything again.
export async function placeOrder(request: OrderRequest): Promise<OrderResult> {
  const failed = { error: "Could not send the order. Try again or tell the staff." };
  if (!isAdminConfigured || !Array.isArray(request?.items) || String(request.note).length > 200) return failed;

  const { data, error } = await createAdminClient().rpc("place_order", {
    p_slug: request.slug,
    p_table_token: request.token,
    p_items: request.items,
    p_note: request.note,
    p_expected_total: request.expectedTotal,
    p_key: request.key,
  });
  if (error) {
    const message = messages[error.message];
    return message ? { error: message, reload: true } : failed;
  }
  return { number: (data as { number: number }).number };
}
