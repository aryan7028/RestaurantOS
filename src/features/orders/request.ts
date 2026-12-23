// Checks the shape of what the browser sends. The database function checks the meaning.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type OrderRequest = {
  slug: string;
  token: string;
  key: string;
  items: { variant_id: string; quantity: number }[];
  note: string;
  expectedTotal: number;
};

export function parseOrder(input: unknown): OrderRequest | null {
  const o = input as Partial<OrderRequest> | null;
  if (!o || typeof o.slug !== "string" || typeof o.token !== "string" || typeof o.note !== "string") return null;
  if (typeof o.key !== "string" || !UUID.test(o.key) || !Number.isSafeInteger(o.expectedTotal)) return null;
  if (!Array.isArray(o.items) || o.items.length < 1 || o.items.length > 30) return null;
  const items = [];
  for (const line of o.items) {
    if (!line || !UUID.test(String(line.variant_id)) || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 20) return null;
    items.push({ variant_id: line.variant_id, quantity: line.quantity }); // anything else is dropped
  }
  return { slug: o.slug, token: o.token, key: o.key, items, note: o.note.trim().slice(0, 200), expectedTotal: o.expectedTotal as number };
}

// A random ID for one order attempt. Works on plain http too (crypto.randomUUID does not).
export function newKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
}
