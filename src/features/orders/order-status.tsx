"use client";

import { useEffect, useState } from "react";
import { getOrderStatus } from "./status-actions";
import type { Status } from "./types";

const words: Record<Status, string> = {
  new: "waiting for the kitchen",
  preparing: "being prepared",
  ready: "ready",
  served: "served",
  cancelled: "not accepted. Please speak to the staff",
};

export function OrderStatus({ number, token }: { number: number; token: string }) {
  const [status, setStatus] = useState<Status>("new");

  useEffect(() => {
    let active = true;
    const check = () =>
      getOrderStatus(token)
        .then((next) => active && next && setStatus(next))
        .catch(() => {}); // offline: keep the last answer and try again
    check();
    const timer = setInterval(check, 5_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [token]);

  return (
    <p role="status" className="border-2 border-slip p-3 font-bold">
      Order #{number}: {words[status]}.
    </p>
  );
}
