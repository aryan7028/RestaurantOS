import "server-only";
import { getMembership } from "@/features/restaurant/queries";
import type { Status } from "./status";

export type Ticket = {
  id: string;
  number: number;
  table: string;
  status: Status;
  minutes: number;
  note: string;
  items: { id: string; quantity: number; name: string }[];
};

type Row = {
  id: string;
  order_number: number;
  status: Status;
  note: string;
  created_at: string;
  dining_tables: { label: string } | null;
  order_items: { id: string; quantity: number; item_name: string; variant_name: string }[];
};

// Open orders of the logged-in person's restaurant. Runs as that person, so RLS applies.
export async function getOpenOrders() {
  const me = await getMembership();
  if (!me) return null;

  const yesterday = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(Date.now() - 86_400_000);
  const { data, error } = await me.supabase
    .from("orders")
    .select("id, order_number, status, note, created_at, dining_tables (label), order_items (id, quantity, item_name, variant_name)")
    .eq("restaurant_id", me.restaurant.id)
    .in("status", ["new", "preparing", "ready"])
    .gte("business_date", yesterday)
    .order("created_at"); // oldest first
  if (error) throw new Error("Could not load orders.");

  const tickets: Ticket[] = (data as unknown as Row[]).map((row) => ({
    id: row.id,
    number: row.order_number,
    table: row.dining_tables?.label ?? "?",
    status: row.status,
    minutes: Math.max(0, Math.floor((Date.now() - Date.parse(row.created_at)) / 60_000)),
    note: row.note,
    items: row.order_items.map((i) => ({
      id: i.id,
      quantity: i.quantity,
      name: i.variant_name ? `${i.item_name} (${i.variant_name})` : i.item_name,
    })),
  }));
  return { restaurantId: me.restaurant.id, restaurantName: me.restaurant.name, tickets };
}
