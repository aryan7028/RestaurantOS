// Tries to cheat the order function.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { db, A, users, as, setup } from "./setup.mjs";

before(setup);

const VARIANT_A = "a3000000-0000-0000-0000-000000000000"; // Demo Café samosa, ₹20
const VARIANT_B = "b3000000-0000-0000-0000-000000000000"; // another restaurant's item
let token;

const order = ({ variant = VARIANT_A, quantity = 2, total = 4000, key = crypto.randomUUID(), t = token, note = "", role = "service_role", user = null } = {}) =>
  as(user, `select * from place_order('demo-cafe', '${t}', '${key}',
    '[{"variant_id": "${variant}", "quantity": ${quantity}, "price_paise": 1}]', '${note}', ${total})`, role);
const count = async () => (await db.query(`select count(*)::int as n from orders where restaurant_id = '${A}'`)).rows[0].n;

test("an order is saved with the database's price and a copy of the name", async () => {
  token = (await db.query(`select qr_token from dining_tables where restaurant_id = '${A}'`)).rows[0].qr_token;
  const { rows } = await order({ note: "Less spicy" });
  assert.equal(rows[0].total_paise, 4000);
  await db.exec("update menu_items set name = 'Renamed' where id = 'a2000000-0000-0000-0000-000000000000'");
  const saved = (await db.query("select item_name, unit_price_paise, quantity from order_items")).rows;
  assert.deepEqual(saved, [{ item_name: "Samosa", unit_price_paise: 2000, quantity: 2 }]);
});

test("sending the same order twice saves it once", async () => {
  const key = crypto.randomUUID();
  const before = await count();
  const first = (await order({ key })).rows[0];
  const second = (await order({ key })).rows[0];
  assert.equal(second.order_number, first.order_number);
  assert.equal(await count(), before + 1);
});

test("bad orders are refused and nothing is saved", async () => {
  const before = await count();
  await assert.rejects(order({ total: 2 }), /price_changed/);
  await assert.rejects(order({ variant: VARIANT_B, total: 28000 }), /item_unavailable/);
  await assert.rejects(order({ quantity: 0, total: 0 }), /bad_items/);
  await assert.rejects(order({ quantity: 500, total: 1000000 }), /bad_items/);
  await assert.rejects(order({ t: "wrong" }), /table_not_found/);
  await db.exec("update menu_items set is_available = false where restaurant_id = '" + A + "'");
  await assert.rejects(order(), /item_unavailable/);
  await db.exec("update menu_items set is_available = true");
  await db.exec(`update restaurants set accepting_orders = false where id = '${A}'`);
  await assert.rejects(order(), /not_accepting/);
  await db.exec(`update restaurants set accepting_orders = true where id = '${A}'`);
  assert.equal(await count(), before);
});

test("browsers cannot call the order function directly", async () => {
  await assert.rejects(order({ role: "anon" }), /permission denied/);
  await assert.rejects(order({ role: "authenticated", user: users.ownerA }), /permission denied/);
});

test("one table cannot flood the kitchen", async () => {
  await assert.rejects(async () => {
    for (let i = 0; i < 6; i++) await order();
  }, /too_many_orders/);
});

const TABLE_A = "a4000000-0000-0000-0000-000000000000";
const staffOrder = (user, total = 2000, role = "authenticated") =>
  as(user, `select * from place_staff_order('${TABLE_A}', '${crypto.randomUUID()}',
    '[{"variant_id": "${VARIANT_A}", "quantity": 1}]', '', ${total})`, role);

test("owners and waiters can order for a table, even past the customer limit", async () => {
  const waiter = "55555555-5555-5555-5555-555555555555";
  await db.query("insert into auth.users (id) values ($1)", [waiter]);
  await db.exec(`insert into restaurant_members (restaurant_id, user_id, role) values ('${A}', '${waiter}', 'waiter')`);
  assert.equal((await staffOrder(users.ownerA)).rows[0].total_paise, 2000);
  assert.equal((await staffOrder(waiter)).rows.length, 1);
  assert.equal((await db.query("select count(*)::int as n from orders where source = 'staff'")).rows[0].n, 2);
});

test("others cannot place staff orders, and prices are still checked", async () => {
  for (const user of [users.ownerB, users.cookA, users.stranger]) await assert.rejects(staffOrder(user), /table_not_found/);
  await assert.rejects(staffOrder(null, 2000, "anon"), /permission denied/);
  await assert.rejects(staffOrder(users.ownerA, 1), /price_changed/);
  await assert.rejects(as(users.ownerA, `select * from private.save_order('${A}', '${TABLE_A}', '${crypto.randomUUID()}', '[]', '', 0, 'staff')`), /permission denied/);
});
