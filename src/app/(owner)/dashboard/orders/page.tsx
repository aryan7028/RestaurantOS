import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { getHistory } from "@/features/history/queries";
import { addDays, chosenDate, summarise, todayInIndia } from "@/features/history/summary";
import { TodayPanel } from "@/features/history/today-panel";
import { formatRupees } from "@/lib/money/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type Props = { searchParams: Promise<{ date?: string | string[] }> };

const statusNames = { new: "Waiting", preparing: "Preparing", ready: "Ready", served: "Served", cancelled: "Rejected" };
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit" });
const day = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short" });

export default function OrdersPage(props: Props) {
  return (
    <>
      <h1 className="page-title mb-8">Orders and sales</h1>
      <Suspense fallback={<p>Loading your orders...</p>}>
        <Orders {...props} />
      </Suspense>
    </>
  );
}

async function Orders({ searchParams }: Props) {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;

  const today = todayInIndia();
  const date = chosenDate((await searchParams).date, today);
  const week = await getHistory(date);
  if (!week) return <p>This account cannot see sales.</p>;

  const orders = week.filter((o) => o.date === date);
  const total = summarise(orders);

  return (
    <div className="space-y-8">
      <form className="flex flex-wrap items-end gap-2">
        <label className="font-semibold">
          Date
          <input key={date} type="date" name="date" defaultValue={date} max={today} className="field" />
        </label>
        <button className="button-primary">Show</button>
        <Link href={`/dashboard/orders?date=${addDays(date, -1)}`} className="inline-flex min-h-11 items-center underline">Previous day</Link>
        {date < today && <Link href="/dashboard/orders" className="inline-flex min-h-11 items-center underline">Today</Link>}
      </form>

      <TodayPanel title={day(date)} total={total} />

      <section className="card">
        <h2 className="section-title mb-3">Last 7 days</h2>
        <ul className="divide-y divide-line">
          {[0, 1, 2, 3, 4, 5, 6].map((back) => {
            const each = addDays(date, -back);
            const result = summarise(week.filter((o) => o.date === each));
            return (
              <li key={each}>
                <Link href={`/dashboard/orders?date=${each}`} className="flex min-h-11 items-center justify-between gap-3">
                  <span className="underline">{day(each)}</span>
                  <span>{result.servedCount} orders · <strong>{formatRupees(result.servedPaise)}</strong></span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="card">
        <h2 className="section-title mb-3">All orders on {day(date)}</h2>
        {orders.length === 0 && <p>No orders.</p>}
        <ul className="divide-y divide-line">
          {orders.map((order) => (
            <li key={order.id}>
              <details>
                <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span>#{order.number} · Table {order.table} · {time(order.createdAt)}</span>
                  <span>{statusNames[order.status]} · <strong>{formatRupees(order.totalPaise)}</strong></span>
                </summary>
                <ul className="pb-3 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id}>{item.quantity} × {item.name} · {formatRupees(item.unitPricePaise * item.quantity)}</li>
                  ))}
                  {order.note && <li>Note: {order.note}</li>}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
