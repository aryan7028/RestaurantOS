"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { formatRupees } from "@/lib/money/format";
import { getOrderStatuses, type TrackedOrder } from "./actions";

const labels = {
  new: "Waiting for the kitchen",
  preparing: "Being prepared",
  ready: "Ready",
  served: "Served",
  cancelled: "Not accepted. Please speak to the staff.",
};

// The tokens of this visitor's orders, kept until the browser tab is closed.
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const memory = new Map<string, string>(); // used if the browser blocks storage
function read(key: string) {
  try {
    return sessionStorage.getItem(key) ?? memory.get(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}

export function rememberOrder(key: string, token: string) {
  const next = [...new Set([...read(key).split(",").filter(Boolean), token])].slice(-10).join(",");
  memory.set(key, next);
  try {
    sessionStorage.setItem(key, next);
  } catch {
    // storage is blocked: kept until refresh
  }
  listeners.forEach((listener) => listener());
}

export function OrderStatus({ storageKey }: { storageKey: string }) {
  const tokens = useSyncExternalStore(subscribe, () => read(storageKey), () => "");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [failed, setFailed] = useState(false);

  const check = useCallback(async () => {
    if (!tokens || !navigator.onLine) return setFailed(Boolean(tokens));
    try {
      setOrders(await getOrderStatuses(tokens.split(",")));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [tokens]);

  useEffect(() => {
    const first = setTimeout(check, 0);
    const timer = setInterval(check, 8_000);
    window.addEventListener("online", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      window.removeEventListener("online", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [check]);

  if (!tokens) return null;
  return (
    <section aria-live="polite" className="mx-5 mt-4 space-y-1 rounded-lg border border-line bg-panel p-4 text-sm">
      <h2 className="font-serif text-xl">Your orders</h2>
      {failed && <p className="text-warm">Cannot check right now. This may be out of date.</p>}
      {orders.map((order) => (
        <p key={order.token} className="flex justify-between gap-3">
          <span>
            #{order.number} · <strong>{labels[order.status]}</strong>
          </span>
          <span>{formatRupees(order.totalPaise)}</span>
        </p>
      ))}
    </section>
  );
}
