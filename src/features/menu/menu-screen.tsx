"use client"; // runs in the browser, because it reacts to taps

import { useState, useTransition } from "react";
import { cartLines } from "@/features/cart/cart";
import { useCart } from "@/features/cart/use-cart";
import { placeOrder } from "@/features/orders/actions";
import { OrderStatus, rememberOrder } from "@/features/orders/order-status";
import { attemptKey, forgetAttempt } from "@/features/orders/attempt";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { formatRupees } from "@/lib/money/format";
import type { PublicMenu } from "./queries";

const foodLabels = { veg: "Veg", non_veg: "Non-veg", egg: "Egg" };
// The usual Indian food marks: green for veg, red for non-veg, amber for egg. Text is shown too.
const foodColors = { veg: "border-accent text-accent", non_veg: "border-warm text-warm", egg: "border-muted text-muted" };

export function MenuScreen({ menu, slug, token }: { menu: PublicMenu; slug: string; token: string }) {
  const { categories } = menu;
  const [chosen, setCategory] = useState("");
  const cartKey = `cart:${slug}:${token}`;
  const [cart, change, clear] = useCart(cartKey);
  const [sending, startSending] = useTransition();
  const [error, setError] = useState("");
  const [sent, setSent] = useState<{ orderNumber: number; totalPaise: number } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [instructions, setInstructions] = useState("");

  const category = categories.find((c) => c.id === chosen) ?? categories[0];
  // Without a valid table (or when orders are paused) the menu is read-only.
  const canOrder = menu.tableLabel !== null && menu.acceptingOrders;
  const lines = canOrder ? cartLines(cart, categories) : [];
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.totalPaise, 0);

  function send() {
    const items = lines.map((line) => ({ variant_id: line.id, quantity: line.quantity }));
    const storageKey = `${cartKey}:attempt`;
    const key = attemptKey(storageKey, JSON.stringify([items, instructions]));

    setError("");
    startSending(async () => {
      try {
        const result = await placeOrder({ slug, token, key, items, note: instructions, expectedTotal: total });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        setSent(result);
        if (result.publicToken) rememberOrder(`orders:${cartKey}`, result.publicToken);
        setReviewing(false);
        setInstructions("");
        clear();
        forgetAttempt(storageKey);
      } catch {
        setError("No reply from the restaurant. Check your connection and press Send again.");
      }
    });
  }

  return (
    <div className="room">
      {/* The restaurant's own colour, chosen in the dashboard. */}
      <div className="h-1.5" style={{ backgroundColor: menu.accent }} />
      <main className="mx-auto flex min-h-screen max-w-md flex-col">
        <div className="flex justify-end px-5 pt-3">
          <ThemeToggle />
        </div>
        {/* Photos are already resized before upload, so plain img tags are enough. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {menu.coverUrl && <img src={menu.coverUrl} alt="" className="arch mx-5 mt-3 h-44 object-cover" />}
        <header className="space-y-3 px-5 pt-4 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {menu.logoUrl && <img src={menu.logoUrl} alt="" className="mx-auto h-14 w-14 object-contain" />}
          <h1 className="font-serif text-5xl leading-none break-words">{menu.name}</h1>
          {menu.tableLabel !== null && <p className="text-muted">Table {menu.tableLabel}</p>}
          {menu.tableLabel === null && <p className="rounded-lg border border-line bg-panel p-3 text-sm">Scan the QR code on your table to order.</p>}
          {!menu.acceptingOrders && <p className="rounded-lg border border-warm p-3 text-sm text-warm">We are not taking orders right now.</p>}
        </header>
        <OrderStatus storageKey={`orders:${cartKey}`} />

        {sent ? (
          <section className="flex flex-1 flex-col gap-5 p-5 text-center" role="status">
            <h2 className="mt-6 font-serif text-5xl">Order #{sent.orderNumber} saved</h2>
            <p className="font-serif text-3xl">{formatRupees(sent.totalPaise)}</p>
            {/* Saved is not the same as accepted, so do not claim the kitchen has seen it. */}
            <p className="text-muted">The status above updates by itself. If it keeps waiting, tell the staff. Pay at the counter.</p>
            <button type="button" onClick={() => setSent(null)} className="pill mt-auto">
              Order something else
            </button>
          </section>
        ) : reviewing ? (
          <section className="flex flex-1 flex-col gap-4 p-5">
            <h2 className="border-b border-line pb-2 font-serif text-4xl">Your order</h2>
            {lines.length === 0 && <p className="text-muted">Your order is empty.</p>}
            <ul className="divide-y divide-line">
              {lines.map((line) => (
                <li key={line.id} className="space-y-2 py-3">
                  <div className="flex justify-between gap-3">
                    <span className="font-serif text-xl">{line.label}</span>
                    <span className="font-semibold">{formatRupees(line.totalPaise)}</span>
                  </div>
                  <Stepper quantity={line.quantity} label={line.label} onChange={(by) => change(line.id, by)} />
                </li>
              ))}
            </ul>
            <label className="block text-sm font-semibold">
              Note for the kitchen
              <textarea
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                maxLength={200}
                rows={2}
                className="field text-base font-normal"
              />
            </label>
            <p className="flex items-baseline justify-between border-t border-line pt-3">
              <span>Total</span>
              <span className="font-serif text-4xl">{formatRupees(total)}</span>
            </p>
            {error && <p role="alert" className="rounded-lg border border-warm p-3 text-sm text-warm">{error}</p>}
            <button type="button" onClick={send} disabled={sending || lines.length === 0} className="pill mt-auto disabled:opacity-60">
              {sending ? "Sending..." : "Send order"}
            </button>
            <button type="button" disabled={sending} onClick={() => { setReviewing(false); setError(""); }} className="pill-quiet">
              Back to menu
            </button>
          </section>
        ) : (
          <>
            {!category && <p className="p-5 text-center text-muted">The menu is not ready yet.</p>}
            {category && (
              <nav aria-label="Categories" className="sticky top-0 z-10 mt-5 flex gap-5 overflow-x-auto border-b border-line bg-room px-5">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={c.id === category.id}
                    onClick={() => setCategory(c.id)}
                    className={`min-h-12 shrink-0 border-b-2 transition-colors ${c.id === category.id ? "border-accent font-semibold" : "border-transparent text-muted"}`}
                  >
                    {c.name}
                  </button>
                ))}
              </nav>
            )}

            <ul className="flex-1 divide-y divide-line px-5">
              {category?.items.map((item) => (
                <li key={item.id} className={`py-5 ${item.isAvailable ? "" : "text-muted"}`}>
                  <div className="flex items-start gap-4">
                    {item.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.imageUrl} alt="" loading="lazy" className="h-16 w-16 shrink-0 rounded-full object-cover" />
                    )}
                    <div className="min-w-0 flex-1 break-words">
                      <h2 className={`font-serif text-2xl leading-tight ${item.isAvailable ? "" : "line-through"}`}>{item.name}</h2>
                      <p className={`mt-1 inline-block rounded border px-1.5 text-xs ${foodColors[item.foodType]}`}>{foodLabels[item.foodType]}</p>
                      {item.description && <p className="mt-1 text-sm text-muted">{item.description}</p>}
                      {!item.isAvailable && <p className="mt-1 text-sm font-semibold">Sold out today</p>}
                    </div>
                  </div>
                  {item.isAvailable &&
                    item.variants.map((variant) => {
                      const quantity = cart[variant.id] ?? 0;
                      const label = `${item.name} ${variant.name}`.trim();
                      return (
                        <div key={variant.id} className="mt-2 flex min-h-11 items-center gap-3">
                          <span className="flex-1 text-sm text-muted">{variant.name}</span>
                          <span className="font-semibold">{formatRupees(variant.pricePaise)}</span>
                          {!canOrder ? null : quantity === 0 ? (
                            <button type="button" aria-label={`Add ${label}`} onClick={() => change(variant.id, 1)} className="h-11 w-32 rounded-full border border-accent font-semibold text-accent transition-transform active:scale-95">
                              Add
                            </button>
                          ) : (
                            <Stepper quantity={quantity} label={label} onChange={(by) => change(variant.id, by)} />
                          )}
                        </div>
                      );
                    })}
                </li>
              ))}
            </ul>

            {count > 0 && (
              <div className="sticky bottom-0 border-t border-line bg-room p-4">
                <button type="button" onClick={() => setReviewing(true)} className="pill w-full">
                  View order · {count} {count === 1 ? "item" : "items"} · {formatRupees(total)}
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Stepper({ quantity, label, onChange }: { quantity: number; label: string; onChange: (by: number) => void }) {
  return (
    <div className="flex w-32 items-center justify-between rounded-full bg-accent text-on-accent">
      <button type="button" aria-label={`Remove one ${label}`} onClick={() => onChange(-1)} className="h-11 w-11 rounded-full text-xl">
        −
      </button>
      <span aria-live="polite" className="font-semibold">
        {quantity}
      </span>
      <button type="button" aria-label={`Add one more ${label}`} onClick={() => onChange(1)} className="h-11 w-11 rounded-full text-xl">
        +
      </button>
    </div>
  );
}
