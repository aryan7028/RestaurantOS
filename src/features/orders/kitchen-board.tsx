"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/features/theme/theme-toggle";
import { loadOrders, moveOrder } from "./kitchen-actions";
import type { Ticket as Order } from "./queries";
import type { Status } from "./status";
import { useLiveOrders, useOrderSound, useScreenAwake } from "./use-kitchen-alerts";

const CHECK_EVERY = 15_000; // backup, in case the live connection drops

// The three columns, left to right. Orders stay oldest first inside each one.
const lanes: { status: Status; title: string; rule: string }[] = [
  { status: "new", title: "New", rule: "border-warm" },
  { status: "preparing", title: "Cooking", rule: "border-muted" },
  { status: "ready", title: "Ready", rule: "border-accent" },
];

type BoardProps = { restaurantId: string; restaurantName: string; initial: Order[] };

export function KitchenBoard({ restaurantId, restaurantName, initial }: BoardProps) {
  const [orders, setOrders] = useState(initial);
  const [offline, setOffline] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState("");
  const latest = useRef(0); // ignores replies that arrive out of order

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const result = await loadOrders();
      if (request !== latest.current || !result) return;
      setOrders(result.tickets);
      setOffline(false);
    } catch {
      if (request === latest.current) setOffline(true);
    }
  }, []);

  useEffect(() => {
    const timer = setInterval(reload, CHECK_EVERY);
    window.addEventListener("online", reload);
    document.addEventListener("visibilitychange", reload);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", reload);
      document.removeEventListener("visibilitychange", reload);
    };
  }, [reload]);

  const live = useLiveOrders(restaurantId, reload);
  const sound = useOrderSound(orders.filter((o) => o.status === "new").map((o) => o.id));
  useScreenAwake();

  async function move(order: Order, status: Status) {
    setBusy(order.id);
    setMessage("");
    try {
      const result = await moveOrder(order.id, order.status, status);
      if (result.error) setMessage(result.error);
    } catch {
      setMessage("No connection. The order was not changed.");
    }
    await reload();
    setBusy("");
  }

  return (
    <main className="room p-4 sm:p-6">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line pb-3">
        <div className="mr-auto">
          <h1 className="font-serif text-4xl leading-none">Kitchen</h1>
          <p className="mt-1 text-sm text-muted">{restaurantName} · oldest first · {live ? "live" : "checking every 15 seconds"}</p>
        </div>
        <ThemeToggle />
        <button type="button" onClick={sound.toggle} aria-pressed={sound.on} className={`min-h-12 rounded-full border-2 px-5 font-semibold ${sound.on ? "border-accent text-accent" : "border-warm text-warm"}`}>
          {sound.on ? "Sound on" : "Turn sound on"}
        </button>
      </header>

      {offline && <p role="alert" className="mt-4 rounded-md border-4 border-warm p-4 text-xl font-bold text-warm">Not updating. Check the internet. New orders may be missing.</p>}
      {message && <p role="alert" className="mt-4 rounded-md border-2 border-warm p-3 font-semibold text-warm">{message}</p>}
      {orders.length === 0 && <p className="py-16 text-center font-serif text-4xl text-muted">No open orders.</p>}

      {orders.length > 0 && (
        <div className="mt-5 grid items-start gap-5 md:grid-cols-3">
          {lanes.map((lane) => {
            const inLane = orders.filter((o) => o.status === lane.status);
            return (
              <section key={lane.status} aria-label={lane.title} className={`border-t-2 pt-3 ${lane.rule}`}>
                <h2 className="font-serif text-3xl">
                  {lane.title} <span className="text-muted">{inLane.length}</span>
                </h2>
                <ul className="mt-3 space-y-4">
                  {inLane.map((order) => (
                    <Ticket key={order.id} order={order} busy={busy !== ""} onMove={move} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}

// How long an order has waited. Words and colour together, for colour-blind staff.
function waitFor(status: Status, minutes: number) {
  if (status === "ready") return { look: "text-accent", text: "Ready" };
  if (status === "new") return { look: "text-warm", text: `New · ${minutes} min` };
  if (minutes >= 10) return { look: "rounded-full bg-warm px-3 text-room", text: `Late · ${minutes} min` };
  if (minutes >= 5) return { look: "text-warm", text: `${minutes} min` };
  return { look: "text-muted", text: `${minutes} min` };
}

type TicketProps = { order: Order; busy: boolean; onMove: (order: Order, status: Status) => void };

function Ticket({ order, busy, onMove }: TicketProps) {
  const [confirmReject, setConfirmReject] = useState(false);
  const wait = waitFor(order.status, order.minutes);
  const big = "min-h-16 w-full cursor-pointer rounded-md text-xl font-semibold transition-transform active:scale-[.98] disabled:opacity-60";

  return (
    <li className={`rounded-md border bg-panel p-4 ${order.status === "new" ? "border-2 border-warm" : "border-line"}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-3xl font-semibold break-words">Table {order.table}</h3>
        <span className={`shrink-0 font-semibold ${wait.look}`}>{wait.text}</span>
      </div>
      <p className="text-sm text-muted">Order #{String(order.number).padStart(3, "0")}</p>
      <ul className="my-3 space-y-1 text-xl font-medium">
        {order.items.map((item) => (
          <li key={item.id} className="break-words">
            {item.quantity} × {item.name}
          </li>
        ))}
      </ul>
      {order.note && <p className="mb-3 rounded-md border-2 border-warm p-2 font-semibold">Note: {order.note}</p>}

      {order.status === "new" && (
        <div className="space-y-2">
          <button type="button" disabled={busy} onClick={() => onMove(order, "preparing")} className={`${big} bg-accent text-on-accent`}>
            Accept
          </button>
          {/* Two taps, so a stray touch cannot reject an order. */}
          <button
            type="button"
            disabled={busy}
            onClick={() => (confirmReject ? onMove(order, "cancelled") : setConfirmReject(true))}
            onBlur={() => setConfirmReject(false)}
            className="min-h-12 w-full cursor-pointer rounded-md border border-line font-semibold text-warm"
          >
            {confirmReject ? "Tap again to reject" : "Reject"}
          </button>
        </div>
      )}
      {order.status === "preparing" && (
        <button type="button" disabled={busy} onClick={() => onMove(order, "ready")} className={`${big} bg-fg text-room`}>
          Mark ready
        </button>
      )}
      {order.status === "ready" && (
        <button type="button" disabled={busy} onClick={() => onMove(order, "served")} className={`${big} border-2 border-accent`}>
          Served
        </button>
      )}
    </li>
  );
}
