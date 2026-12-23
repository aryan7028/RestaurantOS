"use client";

import { newKey } from "./request";

// The same slip sent again reuses its key, even after a refresh,
// so a lost reply cannot create a second order.
const memory = new Map<string, { content: string; key: string }>(); // if storage is blocked

export function attemptKey(storageKey: string, content: string) {
  let saved = memory.get(storageKey);
  try {
    saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null") ?? saved;
  } catch {
    // nothing usable saved
  }
  const attempt = saved?.content === content ? saved : { content, key: newKey() };
  memory.set(storageKey, attempt);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(attempt));
  } catch {
    // storage is blocked: kept until refresh
  }
  return attempt.key;
}

export function forgetAttempt(storageKey: string) {
  memory.delete(storageKey);
  try {
    sessionStorage.removeItem(storageKey);
  } catch {
    // nothing to remove
  }
}
