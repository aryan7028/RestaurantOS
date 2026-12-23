"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/browser";

const watchNetwork = (onChange: () => void) => {
  addEventListener("online", onChange);
  addEventListener("offline", onChange);
  return () => {
    removeEventListener("online", onChange);
    removeEventListener("offline", onChange);
  };
};

// Reloads on every change, with a 15 second backup check in case the live link drops.
export function useLiveOrders() {
  const router = useRouter();
  const online = useSyncExternalStore(watchNetwork, () => navigator.onLine, () => true);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const db = createClient();
    const reload = () => router.refresh();
    let closed = false;
    let channel: ReturnType<typeof db.channel> | undefined;
    db.auth.getSession().then(async ({ data }) => {
      await db.realtime.setAuth(data.session?.access_token);
      if (closed) return;
      channel = db
        .channel("kitchen-orders")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, reload)
        .subscribe((status) => {
          setLive(status === "SUBSCRIBED");
          if (status === "SUBSCRIBED") reload(); // catch anything missed while away
        });
    });
    const timer = setInterval(reload, 15_000);
    addEventListener("online", reload);
    return () => {
      closed = true;
      clearInterval(timer);
      removeEventListener("online", reload);
      if (channel) db.removeChannel(channel);
    };
  }, [router]);

  return { online, live };
}
