"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { changeQuantity, type Cart } from "./cart";

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

// Keeps the cart through a page refresh (until the browser tab is closed).
export function useCart(key: string) {
  const [memory, setMemory] = useState("{}"); // used if the browser blocks storage
  const saved = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return sessionStorage.getItem(key) ?? memory;
      } catch {
        return memory;
      }
    },
    () => "{}",
  );
  const cart = useMemo<Cart>(() => {
    try {
      return JSON.parse(saved) ?? {};
    } catch {
      return {};
    }
  }, [saved]);

  function save(value: Cart) {
    const next = JSON.stringify(value);
    setMemory(next);
    try {
      sessionStorage.setItem(key, next);
    } catch {
      // storage is blocked: the cart still works until refresh
    }
    listeners.forEach((listener) => listener());
  }

  const change = (variantId: string, by: number) => save(changeQuantity(cart, variantId, by));
  const clear = () => save({});

  return [cart, change, clear] as const;
}
