"use client"; // runs in the browser, because it reacts to taps

import { useState } from "react";
import { cartLines, changeQuantity, type Cart } from "@/features/cart/cart";
import { formatRupees } from "@/lib/money/format";
import { categories, menuItems, type Category } from "./mock-menu";

export function MenuScreen() {
  const [category, setCategory] = useState<Category>("Snacks");
  const [cart, setCart] = useState<Cart>({});
  const [reviewing, setReviewing] = useState(false);
  const [instructions, setInstructions] = useState("");

  const lines = cartLines(cart);
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + line.totalPaise, 0);
  const change = (id: string, by: number) => setCart((current) => changeQuantity(current, id, by));

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col bg-paper font-slip text-slip">
      <header className="space-y-3 p-5 pb-0">
        <p className="text-xs">SAMPLE DATA · TABLE 07</p>
        <h1 className="font-display text-4xl leading-none uppercase">
          Demo
          <br />
          Café
        </h1>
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
          <p className="border-2 border-slip p-3 text-sm">
            Preview only. Ordering is not connected yet, so nothing is sent to the kitchen.
          </p>
          <button type="button" onClick={() => setReviewing(false)} className="mt-auto min-h-14 bg-slip font-bold text-white">
            BACK TO MENU
          </button>
        </section>
      ) : (
        <>
          <nav aria-label="Categories" className="sticky top-0 z-10 mx-5 mt-4 flex gap-2 border-y-2 border-dashed border-slip bg-paper py-2">
            {categories.map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={name === category}
                onClick={() => setCategory(name)}
                className={`min-h-11 px-3 text-sm uppercase ${name === category ? "bg-slip font-bold text-white" : ""}`}
              >
                {name}
              </button>
            ))}
          </nav>

          <ul className="flex-1 space-y-5 p-5">
            {menuItems
              .filter((item) => item.category === category)
              .map((item) => (
                <li key={item.id} className={item.isAvailable ? "" : "text-slip/60"}>
                  <h2 className={`font-bold ${item.isAvailable ? "" : "line-through"}`}>{item.name}</h2>
                  <p className="text-xs">
                    {item.isVeg ? "VEG" : "NON-VEG"} · {item.note}
                  </p>
                  {!item.isAvailable && <p className="text-xs font-bold">SOLD OUT TODAY</p>}
                  {item.isAvailable &&
                    item.variants.map((variant) => {
                      const quantity = cart[variant.id] ?? 0;
                      const label = `${item.name} ${variant.name}`.trim();
                      return (
                        <div key={variant.id} className="mt-2 flex items-center gap-2">
                          <span className="text-sm">{variant.name}</span>
                          <span className="flex-1 border-b-2 border-dotted border-slip/40" />
                          <span className="font-bold">{formatRupees(variant.pricePaise)}</span>
                          {quantity === 0 ? (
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
