// The same slip keeps the same key, even after a refresh, so a retry is not a second order.
// getRandomValues also works on a phone testing over plain http, unlike randomUUID.
function newKey() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (n) => n.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function attemptKey(storageKey: string, slip: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? "null");
    if (saved?.slip === slip) return saved.key as string;
  } catch {}
  const key = newKey();
  try {
    sessionStorage.setItem(storageKey, JSON.stringify({ slip, key }));
  } catch {}
  return key;
}
