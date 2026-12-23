import assert from "node:assert/strict";
import { test } from "node:test";
import { newKey, parseOrder } from "../../src/features/orders/request.ts";

const good = { slug: "demo-cafe", token: "t", note: "", expectedTotal: 100, key: newKey(), items: [{ variant_id: newKey(), quantity: 1, price_paise: 0 }] };

test("only item id and quantity are passed on", () => {
  assert.deepEqual(Object.keys(parseOrder(good).items[0]), ["variant_id", "quantity"]);
});
test("broken input is refused", () => {
  for (const bad of [null, {}, { ...good, items: [] }, { ...good, key: "1" }, { ...good, expectedTotal: 1.5 }, { ...good, items: [{ variant_id: "x", quantity: 1 }] }, { ...good, items: [null] }]) {
    assert.equal(parseOrder(bad), null);
  }
});
