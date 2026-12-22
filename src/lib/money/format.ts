// All money is stored as whole paise: ₹149.50 is 14950.
export function formatRupees(paise: number): string {
  return `₹${(paise / 100).toLocaleString("en-IN")}`;
}
