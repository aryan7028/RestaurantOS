"use client"; // runs in the browser, because it reacts to taps

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cartLines } from "@/features/cart/cart";
import { useCart } from "@/features/cart/use-cart";
import { placeOrder } from "@/features/orders/actions";
import { attemptKey } from "@/features/orders/attempt-key";
import { formatRupees } from "@/lib/money/format";
import type { PublicMenu } from "./queries";

const foodLabels = { veg: "VEG", non_veg: "NON-VEG", egg: "EGG" };

type Props = { menu: PublicMenu; slug: string; token: string };

export function MenuScreen({ menu, slug, token }: Props) {
  const cartKey = `cart:${slug}:${token}`;
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const [sent, setSent] = useState<number | null>(null);
  const { categories } = menu;
  const [chosen, setCategory] = useState("");
  const [cart, change, clear] = useCart(cartKey);
  const [reviewing, setReviewing] = useState(false);
  const [instructions, setInstructions] = useState("");

  const category = categories.find((c) => c.id === chosen) ?? categories[0];
  // Without a valid table (or when orders are paused) the menu is read-only.
  const canOrder = menu.tableLabel !== null && menu.acceptingOrders;
  const lines = canOrder ? cartLines(cart, categories) : [];
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.totalPaise, 0);

  async function send() {
    const items = lines.map((line) => ({ variant_id: line.id, quantity: line.quantity }));
    const note = instructions.trim();
    const key = attemptKey(`${cartKey}:attempt`, JSON.stringify([items, note]));
    setSending(true);
    setProblem("");
    try {
      const result = await placeOrder({ slug, token, items, note, expectedTotal: total, key });
      if ("error" in result) {
        setProblem(result.error);
        if (result.reload) router.refresh();
        return;
      }
      setSent(result.number);
      clear();
      setInstructions("");
      setReviewing(false);
      try {
        sessionStorage.removeItem(`${cartKey}:attempt`);
      } catch {}
    } catch {
      setProblem("We could not confirm your order. Tap send again. The same slip will not be ordered twice.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col bg-paper font-slip text-slip">
      <div className="h-2" style={{ backgroundColor: menu.accent }} />
      {/* Photos are already resized before upload, so plain img tags are enough. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {menu.coverUrl && <img src={menu.coverUrl} alt="" className="h-36 w-full object-cover" />}
      <header className="space-y-3 p-5 pb-0">
        {menu.tableLabel !== null && <p className="text-xs font-bold">TABLE {menu.tableLabel}</p>}
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {menu.logoUrl && <img src={menu.logoUrl} alt="" className="h-14 w-14 object-contain" />}
          <h1 className="min-w-0 font-display text-3xl leading-none break-words uppercase">{menu.name}</h1>
        </div>
        {menu.tableLabel === null && <p className="border-2 border-slip p-3 text-sm">Scan the QR code on your table to order.</p>}
        {!menu.acceptingOrders && <p className="border-2 border-alert p-3 text-sm text-alert">We are not taking orders right now.</p>}
        {sent !== null && !reviewing && (
          <p role="status" className="border-2 border-slip p-3 font-bold">Order #{sent} sent.</p>
        )}
      </header>

      {reviewing ? (
        <section className="flex flex-1 flex-col gap-4 p-5">
          <h2 className="border-y-2 border-dashed border-slip py-3 text-lg font-bold">YOUR SLIP</h2>
          {lines.length === 0 && <p>Your slip is empty.</p>}
          <ul className="space-y-3">
            {lines.map((line) => (
              <li key={line.id} className="space-y-1">
                <div className="flex justify-between gap-3 font-bold">
                  <span>{line.label}</span>
                  <span>{formatRupees(line.totalPaise)}</span>
                </div>
                <Stepper quantity={line.quantity} label={line.label} onChange={(by) => change(line.id, by)} />
              </li>
            ))}
          </ul>
          <label className="block space-y-1 text-sm font-bold">
            NOTE FOR THE KITCHEN
            <textarea
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              maxLength={200}
              rows={2}
              className="w-full border-2 border-slip bg-transparent p-2 text-base font-normal"
            />
          </label>
          <p className="flex justify-between border-t-2 border-dashed border-slip pt-3 text-lg font-bold">
            <span>TOTAL</span>
            <span>{formatRupees(total)}</span>
          </p>
          {problem && <p role="alert" className="border-2 border-alert p-3 text-sm text-alert">{problem}</p>}
          <button type="button" onClick={send} disabled={sending || lines.length === 0} className="mt-auto min-h-14 bg-alert font-bold text-white disabled:opacity-50">
            {sending ? "SENDING..." : "SEND ORDER"}
          </button>
          <button type="button" disabled={sending} onClick={() => setReviewing(false)} className="min-h-14 bg-slip font-bold text-white">
            BACK TO MENU
          </button>
        </section>
      ) : (
        <>
          {!category && <p className="p-5">The menu is not ready yet.</p>}
          {category && (
            <nav aria-label="Categories" className="sticky top-0 z-10 mx-5 mt-4 flex gap-2 overflow-x-auto border-y-2 border-dashed border-slip bg-paper py-2">
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={c.id === category.id}
                  onClick={() => setCategory(c.id)}
                  className={`min-h-11 shrink-0 px-3 text-sm uppercase ${c.id === category.id ? "bg-slip font-bold text-white" : ""}`}
                >
                  {c.name}
                </button>
              ))}
            </nav>
          )}

          <ul className="flex-1 space-y-6 p-5">
            {category?.items.map((item) => (
              <li key={item.id} className={item.isAvailable ? "" : "text-slip/60"}>
                <div className="flex gap-3">
                  <div className="min-w-0 flex-1 break-words">
                    <h2 className={`font-bold ${item.isAvailable ? "" : "line-through"}`}>{item.name}</h2>
                    <p className="text-xs">
                      {[foodLabels[item.foodType], item.description].filter(Boolean).join(" · ")}
                    </p>
                    {!item.isAvailable && <p className="text-xs font-bold">SOLD OUT TODAY</p>}
                  </div>
                  {item.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.imageUrl} alt="" loading="lazy" className="h-20 w-20 object-cover" />
                  )}
                </div>
                {item.isAvailable &&
                  item.variants.map((variant) => {
                    const quantity = cart[variant.id] ?? 0;
                    const label = `${item.name} ${variant.name}`.trim();
                    return (
                      <div key={variant.id} className="mt-2 flex min-h-11 items-center gap-2">
                        <span className="text-sm">{variant.name}</span>
                        <span className="flex-1 border-b-2 border-dotted border-slip/40" />
                        <span className="font-bold">{formatRupees(variant.pricePaise)}</span>
                        {!canOrder ? null : quantity === 0 ? (
                          <button type="button" aria-label={`Add ${label}`} onClick={() => change(variant.id, 1)} className="min-h-11 w-32 border-2 border-slip text-sm font-bold">
                            + ADD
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
            <div className="sticky bottom-0 border-t-2 border-dashed border-slip bg-paper p-5">
              <button type="button" onClick={() => setReviewing(true)} className="min-h-14 w-full bg-slip font-bold text-white">
                REVIEW SLIP · {count} {count === 1 ? "ITEM" : "ITEMS"} · {formatRupees(total)}
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

function Stepper({ quantity, label, onChange }: { quantity: number; label: string; onChange: (by: number) => void }) {
  return (
    <div className="flex w-32 items-center justify-between bg-alert text-white">
      <button type="button" aria-label={`Remove one ${label}`} onClick={() => onChange(-1)} className="h-11 w-11 text-xl">
        −
      </button>
      <span aria-live="polite" className="font-bold">
        {quantity}
      </span>
      <button type="button" aria-label={`Add one more ${label}`} onClick={() => onChange(1)} className="h-11 w-11 text-xl">
        +
      </button>
    </div>
  );
}
