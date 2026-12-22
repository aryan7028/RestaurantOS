import assert from "node:assert/strict";
import { test } from "node:test";
import { cartLines, changeQuantity } from "../../src/features/cart/cart.ts";
import { toMenu } from "../../src/features/menu/shape.ts";

const variant = (id, price_paise, extra = {}) => ({ id, name: "", price_paise, sort_order: 0, archived_at: null, ...extra });
const item = (id, extra = {}) => ({ id, name: id, description: "", food_type: "veg", is_available: true, image_path: null, archived_at: null, item_variants: [variant(`${id}-v`, 1000)], ...extra });
const menu = toMenu(
  [
    { id: "c1", name: "Snacks", menu_items: [item("tea"), item("gone", { archived_at: "2026-01-01" }), item("out", { is_available: false }),
      item("poha", { item_variants: [variant("old", 1, { archived_at: "2026-01-01" }), variant("new", 4000)] })] },
    { id: "c2", name: "Empty", menu_items: [] },
  ],
  (path) => path,
);

test("removed items, removed prices and empty categories are hidden", () => {
  assert.deepEqual(menu.map((c) => c.name), ["Snacks"]);
  assert.deepEqual(menu[0].items.map((i) => i.id), ["out", "poha", "tea"]);
  assert.deepEqual(menu[0].items[1].variants.map((v) => v.id), ["new"]);
});
test("the cart ignores sold-out and removed things", () => {
  const lines = cartLines({ new: 2, "out-v": 1, "gone-v": 1, old: 1 }, menu);
  assert.deepEqual(lines.map((l) => [l.id, l.totalPaise]), [["new", 8000]]);
});
test("quantity stays between 0 and 20", () => {
  assert.equal(changeQuantity({ a: 20 }, "a", 1).a, 20);
  assert.deepEqual(changeQuantity({ a: 1 }, "a", -1), {});
});
