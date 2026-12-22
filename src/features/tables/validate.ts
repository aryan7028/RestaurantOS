export const MAX_TABLES_AT_ONCE = 50;

export function validateLabel(value: unknown) {
  const label = String(value ?? "").trim();
  if (label.length < 1 || label.length > 20) return { error: "Table name must be 1 to 20 characters." };
  return { label };
}

// "12" becomes ["01", "02", ... "12"].
export function tableLabels(value: unknown) {
  const count = Number(value);
  if (!Number.isInteger(count) || count < 1 || count > MAX_TABLES_AT_ONCE) {
    return { error: `Enter a number from 1 to ${MAX_TABLES_AT_ONCE}.` };
  }
  return { labels: Array.from({ length: count }, (_, i) => String(i + 1).padStart(2, "0")) };
}
