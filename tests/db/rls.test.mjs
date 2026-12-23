// Runs the real migrations in a small in-memory Postgres and tries to break the rules.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { db, A, B, users, as, setup } from "./setup.mjs";

before(setup);

test("an owner sees only their own restaurant's rows", async () => {
  for (const table of ["restaurants", "categories", "menu_items", "item_variants", "dining_tables", "orders"]) {
    const column = table === "restaurants" ? "id" : "restaurant_id";
    const { rows } = await as(users.ownerA, `select ${column} as rid from ${table}`);
    assert.deepEqual(rows.map((r) => r.rid), [A], table);
  }
});

test("an owner cannot change another restaurant", async () => {
  const price = await as(users.ownerA, `update item_variants set price_paise = 1 where restaurant_id = '${B}' returning id`);
  assert.equal(price.rows.length, 0);
  await assert.rejects(as(users.ownerA, `insert into categories (restaurant_id, name) values ('${B}', 'Hack')`), /row-level security/);
});

test("rows cannot link across restaurants", async () => {
  await assert.rejects(
    as(users.ownerA, `insert into menu_items (restaurant_id, category_id, name) values ('${A}', 'b1000000-0000-0000-0000-000000000000', 'X')`),
    /foreign key/,
  );
});

test("visitors and strangers get nothing", async () => {
  await assert.rejects(as(null, "select * from menu_items", "anon"), /permission denied/);
  assert.equal((await as(users.stranger, "select * from orders")).rows.length, 0);
});

test("nobody can make themselves a member or an admin", async () => {
  await assert.rejects(as(users.stranger, `insert into restaurant_members values ('${A}', '${users.stranger}', 'owner')`), /permission denied/);
  await assert.rejects(as(users.ownerA, `insert into platform_admins values ('${users.ownerA}')`), /permission denied/);
});

test("kitchen cannot edit the menu or order totals", async () => {
  const edit = await as(users.cookA, "update item_variants set price_paise = 1 returning id");
  assert.equal(edit.rows.length, 0);
  await assert.rejects(as(users.cookA, "update orders set total_paise = 0"), /permission denied/);
  await assert.rejects(as(users.ownerA, `insert into orders (restaurant_id, table_id, order_number, total_paise, idempotency_key)
    values ('${A}', 'a4000000-0000-0000-0000-000000000000', 9, 0, gen_random_uuid())`), /permission denied/);
});

test("kitchen moves an order forward only, and it is recorded", async () => {
  await assert.rejects(as(users.cookA, "update orders set status = 'served'"), /cannot go from new to served/);
  for (const status of ["preparing", "ready", "served"]) {
    const { rows } = await as(users.cookA, `update orders set status = '${status}' returning restaurant_id`);
    assert.deepEqual(rows.map((r) => r.restaurant_id), [A]);
  }
  const events = await as(users.ownerA, "select changed_by from order_status_events");
  assert.equal(events.rows.length, 3);
  assert.equal(events.rows[0].changed_by, users.cookA);
});

const save = (user, restaurant, item, category, variants) =>
  as(user, `select save_menu_item('${restaurant}', ${item ? `'${item}'` : "null"}, '${category}', 'Poha', '', 'veg', null, '${JSON.stringify(variants)}') as id`);
const CAT_A = "a1000000-0000-0000-0000-000000000000";
const HALF_FULL = [{ name: "Half", price_paise: 3000, sort_order: 0 }, { name: "Full", price_paise: 5000, sort_order: 1 }];
const SINGLE = [{ name: "", price_paise: 4000, sort_order: 0 }];

test("an item and its prices are saved and edited together", async () => {
  const id = (await save(users.ownerA, A, null, CAT_A, HALF_FULL)).rows[0].id;
  await save(users.ownerA, A, id, CAT_A, SINGLE);
  const { rows } = await as(users.ownerA, `select name from item_variants where menu_item_id = '${id}' and archived_at is null`);
  assert.deepEqual(rows.map((r) => r.name), [""]);
});

test("a failed save leaves nothing behind, and others cannot save", async () => {
  const count = async () => (await db.query("select count(*)::int as n from menu_items")).rows[0].n;
  const before = await count();
  await assert.rejects(save(users.ownerA, A, null, CAT_A, [{ name: "", price_paise: -1, sort_order: 0 }]), /check constraint/);
  await assert.rejects(save(users.cookA, A, null, CAT_A, SINGLE), /row-level security/);
  await assert.rejects(save(users.ownerB, A, null, CAT_A, SINGLE), /row-level security/);
  assert.equal(await count(), before);
});

test("images can only be added to your own restaurant's folder", async () => {
  const put = (user, folder) => as(user, `insert into storage.objects values ('menu-images', '${folder}/x.jpg')`);
  await put(users.ownerA, A);
  await assert.rejects(put(users.ownerA, B), /row-level security/);
  await assert.rejects(put(users.cookA, A), /row-level security/);
});

test("a deactivated restaurant loses access", async () => {
  await db.exec(`update restaurants set is_active = false where id = '${B}'`);
  assert.equal((await as(users.ownerB, "select * from menu_items")).rows.length, 0);
});

test("only a restaurant's own managers can add or change its tables", async () => {
  const tableA = "a4000000-0000-0000-0000-000000000000";
  const change = `update dining_tables set qr_token = 'stolen', is_active = false where id = '${tableA}' returning id`;
  assert.equal((await as(users.ownerB, change)).rows.length, 0);
  assert.equal((await as(users.cookA, change)).rows.length, 0);
  await assert.rejects(as(users.cookA, "insert into dining_tables (restaurant_id, label) values ('a0000000-0000-0000-0000-000000000000', '99')"));
});

test("another restaurant cannot touch an order", async () => {
  const { rows } = await as(users.ownerB, `update orders set status = 'cancelled' where restaurant_id = '${A}' returning id`);
  assert.equal(rows.length, 0);
});

test("nothing in the public schema is open to visitors who are not logged in", async () => {
  const tables = await db.query(`select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
    and (not relrowsecurity or has_table_privilege('anon', oid, 'select, insert, update, delete'))`);
  assert.deepEqual(tables.rows, []);
  const functions = await db.query(`select proname from pg_proc where pronamespace = 'public'::regnamespace
    and has_function_privilege('anon', oid, 'execute')`);
  assert.deepEqual(functions.rows, []);
});
