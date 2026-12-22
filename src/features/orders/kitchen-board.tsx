"use client";

import { useEffect, useState } from "react";
import { mockOrders, type Order, type Status } from "./mock-orders";

export function KitchenBoard() {
  const [orders, setOrders] = useState(mockOrders);
  const [minutesOpen, setMinutesOpen] = useState(0);

  // Tick once a minute so waiting times grow.
  useEffect(() => {
    const timer = setInterval(() => setMinutesOpen((m) => m + 1), 60_000);
    return () => clearInterval(timer);
  }, []);

  const move = (number: number, status: Status) =>
    setOrders((current) => current.map((o) => (o.number === number ? { ...o, status } : o)));

  const open = orders
    .filter((o) => o.status !== "served" && o.status !== "rejected")
    .sort((a, b) => b.minutesAgo - a.minutesAgo); // oldest first

  return (
    <main className="min-h-screen bg-rail p-4 font-slip text-white sm:p-5">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b-8 border-white/50 pb-3">
        <h1 className="font-display text-3xl uppercase">Kitchen rail</h1>
        <p className="text-sm">SAMPLE DATA · oldest first · not connected to the menu yet</p>
      </header>

      {open.length === 0 && <p className="py-16 text-center text-2xl">No open orders.</p>}

      <ul className="mt-5 grid items-start gap-4 [grid-template-columns:repeat(auto-fill,minmax(16rem,1fr))]">
        {open.map((order) => (
          <Ticket key={order.number} order={order} minutes={order.minutesAgo + minutesOpen} onMove={move} />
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

type TicketProps = { order: Order; minutes: number; onMove: (number: number, status: Status) => void };

function Ticket({ order, minutes, onMove }: TicketProps) {
  const [confirmReject, setConfirmReject] = useState(false);
  const header = headerFor(order.status, minutes);
  const big = "min-h-16 w-full text-xl font-bold";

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
            <li key={item.name}>
              {item.quantity} × {item.name}
            </li>
          ))}
        </ul>
        {order.note && <p className="bg-yellow-200 p-2 text-base uppercase">{order.note}</p>}

        {order.status === "new" && (
          <>
            <button type="button" onClick={() => onMove(order.number, "preparing")} className={`${big} bg-go text-white`}>
              ACCEPT
            </button>
            {/* Two taps, so a stray touch cannot reject an order. */}
            <button
              type="button"
              onClick={() => (confirmReject ? onMove(order.number, "rejected") : setConfirmReject(true))}
              onBlur={() => setConfirmReject(false)}
              className="min-h-12 w-full border-2 border-slip text-base font-bold"
            >
              {confirmReject ? "TAP AGAIN TO REJECT" : "REJECT"}
            </button>
          </>
        )}
        {order.status === "preparing" && (
          <button type="button" onClick={() => onMove(order.number, "ready")} className={`${big} bg-slip text-white`}>
            READY
          </button>
        )}
        {order.status === "ready" && (
          <button type="button" onClick={() => onMove(order.number, "served")} className={`${big} border-2 border-slip`}>
            SERVED
          </button>
        )}
      </div>
    </li>
  );
}
