import assert from "node:assert/strict";
import { test } from "node:test";
import { canMove } from "../../src/features/orders/status.ts";

test("orders only move forward", () => {
  assert.ok(canMove("new", "preparing"));
  assert.ok(canMove("new", "cancelled"));
  assert.ok(!canMove("new", "served"));
  assert.ok(!canMove("served", "new"));
  assert.ok(!canMove("toString", "new"));
});
