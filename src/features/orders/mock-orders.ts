// MOCK DATA. Replaced by live database orders at milestones 9 and 10.
export type Status = "new" | "preparing" | "ready" | "served" | "rejected";
export type Order = {
  number: number;
  table: string;
  minutesAgo: number;
  status: Status;
  items: { quantity: number; name: string }[];
  note?: string;
};

export const mockOrders: Order[] = [
  { number: 18, table: "04", minutesAgo: 12, status: "preparing", items: [{ quantity: 2, name: "Tarri Poha" }, { quantity: 1, name: "Cutting Chai" }], note: "Less spicy" },
  { number: 19, table: "09", minutesAgo: 6, status: "preparing", items: [{ quantity: 3, name: "Samosa" }, { quantity: 1, name: "Paneer Pakoda (Half)" }] },
  { number: 20, table: "07", minutesAgo: 0, status: "new", items: [{ quantity: 2, name: "Samosa" }] },
];
