"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadOrders, moveOrder } from "./kitchen-actions";
import type { Ticket as Order } from "./queries";
import type { Status } from "./status";
import { useLiveOrders, useOrderSound, useScreenAwake } from "./use-kitchen-alerts";

const CHECK_EVERY = 15_000; // backup, in case the live connection drops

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
    <main className="min-h-screen bg-rail p-4 font-slip text-white sm:p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b-8 border-white/50 pb-3">
        <h1 className="font-display text-3xl uppercase">Kitchen rail</h1>
        <p className="text-sm">{restaurantName} · oldest first · {live ? "live" : "checking every 15 seconds"}</p>
        <button type="button" onClick={sound.toggle} aria-pressed={sound.on} className={`min-h-12 border-2 px-4 font-bold ${sound.on ? "border-white" : "border-warn text-warn"}`}>
          {sound.on ? "SOUND ON" : "TURN SOUND ON"}
        </button>
      </header>

      {offline && <p role="alert" className="mt-4 bg-alert p-4 text-xl font-bold">NOT UPDATING. Check the internet. New orders may be missing.</p>}
      {message && <p role="alert" className="mt-4 bg-warn p-3 font-bold text-slip">{message}</p>}
      {orders.length === 0 && <p className="py-16 text-center text-2xl">No open orders.</p>}

      <ul className="mt-5 grid items-start gap-4 [grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))]">
        {orders.map((order) => (
          <Ticket key={order.id} order={order} busy={busy !== ""} onMove={move} />
        ))}
      </ul>
    </main>
  );
}

// Header colour shows urgency. The words say it too, for colour-blind staff.
function headerFor(status: Status, minutes: number) {
  if (status === "ready") return { colour: "bg-go text-white", text: "READY" };
  if (status === "new") return { colour: "bg-slip text-white", text: `NEW · ${minutes} min` };
  if (minutes >= 10) return { colour: "bg-alert text-white", text: `LATE · ${minutes} min` };
  if (minutes >= 5) return { colour: "bg-warn text-slip", text: `${minutes} min` };
  return { colour: "bg-slip text-white", text: `${minutes} min` };
}

type TicketProps = { order: Order; busy: boolean; onMove: (order: Order, status: Status) => void };

function Ticket({ order, busy, onMove }: TicketProps) {
  const [confirmReject, setConfirmReject] = useState(false);
  const header = headerFor(order.status, order.minutes);
  const big = "min-h-16 w-full text-xl font-bold disabled:opacity-60";

  return (
    <li className={`bg-paper text-slip ${order.status === "new" ? "outline-4 outline-green-400" : ""}`}>
      <div className={`flex items-center justify-between p-3 font-bold ${header.colour}`}>
        <h2 className="text-3xl">T {order.table}</h2>
        <span className="text-lg">{header.text}</span>
      </div>
      <div className="space-y-3 p-3 text-xl font-bold">
        <p className="text-base">
          #{String(order.number).padStart(3, "0")} · {order.status.toUpperCase()}
        </p>
        <ul>
          {order.items.map((item) => (
            <li key={item.id} className="break-words">
              {item.quantity} × {item.name}
            </li>
          ))}
        </ul>
        {order.note && <p className="bg-yellow-200 p-2 text-base uppercase">{order.note}</p>}

        {order.status === "new" && (
          <>
            <button type="button" disabled={busy} onClick={() => onMove(order, "preparing")} className={`${big} bg-go text-white`}>
              ACCEPT
            </button>
            {/* Two taps, so a stray touch cannot reject an order. */}
            <button
              type="button"
              disabled={busy}
              onClick={() => (confirmReject ? onMove(order, "cancelled") : setConfirmReject(true))}
              onBlur={() => setConfirmReject(false)}
              className="min-h-12 w-full border-2 border-slip text-base font-bold"
            >
              {confirmReject ? "TAP AGAIN TO REJECT" : "REJECT"}
            </button>
          </>
        )}
        {order.status === "preparing" && (
          <button type="button" disabled={busy} onClick={() => onMove(order, "ready")} className={`${big} bg-slip text-white`}>
            READY
          </button>
        )}
        {order.status === "ready" && (
          <button type="button" disabled={busy} onClick={() => onMove(order, "served")} className={`${big} border-2 border-slip`}>
            SERVED
          </button>
        )}
      </div>
    </li>
  );
}
