import { formatRupees } from "@/lib/money/format";
import type { summarise } from "./summary";

// The day's numbers, used on the Today page and on the Orders page.
export function TodayPanel({ title, total }: { title: string; total: ReturnType<typeof summarise> }) {
  const most = Math.max(1, ...total.topItems.map(([, quantity]) => quantity));
  return (
    <section className="card grid gap-8 md:grid-cols-2">
      <div>
        <h2 className="section-title">{title}</h2>
        <p className="mt-1 font-serif text-7xl leading-none tabular-nums">{formatRupees(total.servedPaise)}</p>
        <p className="mt-3 text-muted">{total.servedCount} served orders. This is the value of served orders, not a record of payments.</p>
        <p className="mt-2 text-sm">
          Still open: {total.openCount} ({formatRupees(total.openPaise)}) · Rejected: {total.rejectedCount}
        </p>
      </div>
      <div>
        <h3 className="mb-2 font-serif text-2xl">Most ordered</h3>
        {total.topItems.length === 0 && <p className="text-muted">Nothing served yet.</p>}
        <ul>
          {total.topItems.map(([name, quantity]) => (
            <li key={name} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_2.5rem] items-center gap-3 py-2">
              <span className="break-words">{name}</span>
              <span aria-hidden="true" className="h-1.5 bg-line">
                <span className="block h-full bg-accent" style={{ width: `${(quantity / most) * 100}%` }} />
              </span>
              <span className="text-right tabular-nums">{quantity}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
