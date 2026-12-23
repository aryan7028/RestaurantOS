"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { cartLines } from "@/features/cart/cart";
import { useCart } from "@/features/cart/use-cart";
import type { MenuCategory } from "@/features/menu/types";
import { attemptKey, forgetAttempt } from "@/features/orders/attempt";
import { formatRupees } from "@/lib/money/format";
import { placeStaffOrder } from "./actions";

type Props = { restaurantId: string; categories: MenuCategory[]; tables: { id: string; label: string }[] };

export function OrderPad({ restaurantId, categories, tables }: Props) {
  const cartKey = `staff-cart:${restaurantId}`;
  const [cart, change, clear] = useCart(cartKey);
  const [tableId, setTableId] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [sending, startSending] = useTransition();

  const lines = cartLines(cart, categories);
  const total = lines.reduce((sum, line) => sum + line.totalPaise, 0);
  const table = tables.find((t) => t.id === tableId);

  function send() {
    if (!table) return setMessage({ text: "Choose a table first.", ok: false });
    const items = lines.map((line) => ({ variant_id: line.id, quantity: line.quantity }));
    const storageKey = `${cartKey}:attempt`;
    const key = attemptKey(storageKey, JSON.stringify([table.id, items, note]));
    setMessage(null);
    startSending(async () => {
      try {
        const result = await placeStaffOrder({ tableId: table.id, key, items, note, expectedTotal: total });
        if ("error" in result) return setMessage({ text: result.error, ok: false });
        setMessage({ text: `Order #${result.orderNumber} sent for table ${table.label}.`, ok: true });
        clear();
        setNote("");
        setTableId(""); // the next order must pick its table again
        forgetAttempt(storageKey);
      } catch {
        setMessage({ text: "No connection. Press Send again; it will not be ordered twice.", ok: false });
      }
    });
  }

  return (
    <main className="mx-auto max-w-xl px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Take an order</h1>
        <Link href="/kitchen" className="inline-flex min-h-11 items-center underline">Kitchen screen</Link>
      </div>

      {tables.length === 0 && <p className="mt-4">Add tables in the dashboard first.</p>}
      <fieldset className="mt-4">
        <legend className="font-semibold">Table</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {tables.map((t) => (
            <button key={t.id} type="button" aria-pressed={t.id === tableId} onClick={() => { setTableId(t.id); setMessage(null); }}
              className={`min-h-12 min-w-14 rounded-md border border-ink px-3 font-bold ${t.id === tableId ? "bg-ink text-white" : ""}`}>
              {t.label}
            </button>
          ))}
        </div>
      </fieldset>

      {categories.map((category) => (
        <section key={category.id} className="mt-6">
          <h2 className="text-lg font-bold">{category.name}</h2>
          <ul className="divide-y divide-ink/15">
            {category.items.flatMap((item) =>
              item.variants.map((variant) => {
                const label = `${item.name} ${variant.name}`.trim();
                const quantity = cart[variant.id] ?? 0;
                return (
                  <li key={variant.id} className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1 break-words">
                      {label} <span className="text-sm">· {formatRupees(variant.pricePaise)}</span>
                    </span>
                    {!item.isAvailable ? (
                      <span className="text-sm font-semibold text-alert">Sold out</span>
                    ) : (
                      <>
                        {quantity > 0 && (
                          <>
                            <button type="button" aria-label={`Remove one ${label}`} onClick={() => change(variant.id, -1)} className="h-11 w-11 rounded-md border border-ink text-xl">−</button>
                            <span aria-live="polite" className="w-6 text-center font-bold">{quantity}</span>
                          </>
                        )}
                        <button type="button" aria-label={`Add ${label}`} onClick={() => change(variant.id, 1)} className="h-11 w-11 rounded-md bg-ink text-xl text-white">+</button>
                      </>
                    )}
                  </li>
                );
              }),
            )}
          </ul>
        </section>
      ))}

      <div className="sticky bottom-0 mt-6 space-y-2 border-t border-ink/20 bg-surface py-3">
        {message && <p role={message.ok ? "status" : "alert"} className={`font-semibold ${message.ok ? "text-go" : "text-alert"}`}>{message.text}</p>}
        {lines.length > 0 && (
          <>
            <input aria-label="Note for the kitchen" placeholder="Note for the kitchen" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} className="field" />
            <button type="button" disabled={sending} onClick={send} className="button-primary w-full">
              {sending ? "Sending..." : `Send ${table ? `to table ${table.label}` : "order"} · ${formatRupees(total)}`}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
