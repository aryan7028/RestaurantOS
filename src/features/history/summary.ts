import type { Status } from "../orders/status";

export type HistoryOrder = {
  id: string;
  number: number;
  date: string; // business date in India, YYYY-MM-DD
  status: Status;
  totalPaise: number;
  createdAt: string;
  table: string;
  note: string;
  items: { id: string; name: string; quantity: number; unitPricePaise: number }[];
};

// Only served orders count as sales. Open ones are shown apart, rejected ones not at all.
export function summarise(orders: HistoryOrder[]) {
  const served = orders.filter((o) => o.status === "served");
  const open = orders.filter((o) => o.status === "new" || o.status === "preparing" || o.status === "ready");
  const sum = (list: HistoryOrder[]) => list.reduce((total, o) => total + o.totalPaise, 0);

  const sold = new Map<string, number>();
  for (const item of served.flatMap((o) => o.items)) sold.set(item.name, (sold.get(item.name) ?? 0) + item.quantity);

  return {
    servedCount: served.length,
    servedPaise: sum(served),
    openCount: open.length,
    openPaise: sum(open),
    rejectedCount: orders.filter((o) => o.status === "cancelled").length,
    topItems: [...sold].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5),
  };
}

export const todayInIndia = (now = Date.now()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);

// Calendar arithmetic on YYYY-MM-DD.
export const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

// A date from the address bar: must be real and not in the future.
export function chosenDate(value: unknown, today: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value > today) return today;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value) ? value : today;
}
