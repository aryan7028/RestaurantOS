export type Status = "new" | "preparing" | "ready" | "served" | "cancelled";

// The only moves allowed. The database trigger enforces the same list.
const moves: Record<Status, Status[]> = {
  new: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["served"],
  served: [],
  cancelled: [],
};
export const canMove = (from: unknown, to: unknown) =>
  typeof from === "string" && Object.hasOwn(moves, from) && moves[from as Status].includes(to as Status);
