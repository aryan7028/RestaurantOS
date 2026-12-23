import "server-only";
import { canManage, getMembership } from "@/features/restaurant/queries";
import { addDays, type HistoryOrder } from "./summary";

type Row = {
  id: string;
  order_number: number;
  business_date: string;
  status: HistoryOrder["status"];
  total_paise: number;
  created_at: string;
  note: string;
  dining_tables: { label: string } | null;
  order_items: { id: string; item_name: string; variant_name: string; quantity: number; unit_price_paise: number }[];
};

const PAGE = 1000; // Supabase returns at most this many rows at a time

// Seven days of orders ending on the chosen date. Runs as the logged-in owner or manager.
export async function getHistory(date: string) {
  const me = await getMembership();
  if (!me || !canManage(me.role)) return null;

  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await me.supabase
      .from("orders")
      .select("id, order_number, business_date, status, total_paise, created_at, note, dining_tables (label), order_items (id, item_name, variant_name, quantity, unit_price_paise)")
      .eq("restaurant_id", me.restaurant.id)
      .gte("business_date", addDays(date, -6))
      .lte("business_date", date)
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Could not load the orders.");
    rows.push(...(data as unknown as Row[]));
    if (data.length < PAGE) break;
  }

  return rows.map(
    (row): HistoryOrder => ({
      id: row.id,
      number: row.order_number,
      date: row.business_date,
      status: row.status,
      totalPaise: row.total_paise,
      createdAt: row.created_at,
      table: row.dining_tables?.label ?? "?",
      note: row.note,
      items: row.order_items.map((i) => ({
        id: i.id,
        name: i.variant_name ? `${i.item_name} (${i.variant_name})` : i.item_name,
        quantity: i.quantity,
        unitPricePaise: i.unit_price_paise,
      })),
    }),
  );
}
