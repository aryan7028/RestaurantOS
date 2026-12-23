"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/browser";

// Calls onChange the moment an order of this restaurant is added or changed.
export function useLiveOrders(restaurantId: string, onChange: () => void) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    const supabase = createClient();
    let stopped = false;
    const channel = supabase.channel(`orders:${restaurantId}`).on(
      "postgres_changes",
      { event: "*", schema: "public", table: "orders", filter: `restaurant_id=eq.${restaurantId}` },
      onChange,
    );
    supabase.auth.getSession().then(async ({ data }) => {
      if (stopped || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      channel.subscribe((status) => {
        setLive(status === "SUBSCRIBED");
        if (status === "SUBSCRIBED") onChange(); // catch up on anything missed while disconnected
      });
    });
    return () => {
      stopped = true;
      supabase.removeChannel(channel);
    };
  }, [restaurantId, onChange]);
  return live;
}

// Beeps for new orders, and again every 30 seconds while one is waiting.
// Browsers only allow sound after a tap, so staff turn it on with a button.
export function useOrderSound(newIds: string[]) {
  const audio = useRef<AudioContext | null>(null);
  const heard = useRef(new Set<string>());
  const [on, setOn] = useState(false);

  const beep = useCallback(() => {
    const context = audio.current;
    if (!context) return;
    context.resume();
    for (const start of [0, 0.25, 0.5]) {
      const tone = context.createOscillator();
      const volume = context.createGain();
      tone.frequency.value = 880;
      volume.gain.value = 0.3;
      tone.connect(volume).connect(context.destination);
      tone.start(context.currentTime + start);
      tone.stop(context.currentTime + start + 0.15);
    }
  }, []);

  const key = newIds.join(",");
  useEffect(() => {
    const ids = key ? key.split(",") : [];
    const arrived = ids.some((id) => !heard.current.has(id));
    ids.forEach((id) => heard.current.add(id));
    if (on && arrived) beep();
    if (!on || ids.length === 0) return;
    const reminder = setInterval(beep, 30_000);
    return () => clearInterval(reminder);
  }, [key, on, beep]);

  function toggle() {
    if (!on) {
      audio.current ??= new AudioContext();
      beep(); // so staff hear that it works
    }
    setOn(!on);
  }
  return { on, toggle };
}

// Stops the tablet from going to sleep while the kitchen screen is open (https or localhost only).
export function useScreenAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let stopped = false;
    async function request() {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock?.request("screen");
        if (stopped) next?.release();
        else lock = next ?? null;
      } catch {
        // not supported or battery saver: the tablet's own settings decide
      }
    }
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", request);
      lock?.release();
    };
  }, []);
}
