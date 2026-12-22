// "149.5" -> 14950 paise. Returns null for anything that is not a sensible price.
export function rupeesToPaise(input: string): number | null {
  const match = /^(\d{1,5})(?:\.(\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}
