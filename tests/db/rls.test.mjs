// Runs the real migrations in a small in-memory Postgres and tries to break the rules.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const A = "a0000000-0000-0000-0000-000000000000";
const B = "b0000000-0000-0000-0000-000000000000";
const users = { ownerA: "11111111-1111-1111-1111-111111111111", ownerB: "22222222-2222-2222-2222-222222222222", cookA: "33333333-3333-3333-3333-333333333333", stranger: "44444444-4444-4444-4444-444444444444" };
const read = (path) => readFileSync(new URL(`../../supabase/${path}`, import.meta.url), "utf8");

// A stand-in for the parts Supabase provides.
const supabaseStandIn = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema auth;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated, service_role;
  grant execute on function auth.uid() to anon, authenticated;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit int, allowed_mime_types text[]);
  create table storage.objects (bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql as
    $$ select (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1] $$;
  grant usage on schema storage to authenticated;
  grant select, insert, delete on storage.objects to authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
`;

// Run one query as a given user, the way the Supabase API would.
async function as(user, sql, role = "authenticated") {
  await db.query("select set_config('test.user_id', $1, false)", [user ?? ""]);
  await db.exec(`set role ${role}`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec("reset role");
  }
}

before(async () => {
  await db.exec(supabaseStandIn);
  for (const file of readdirSync(new URL("../../supabase/migrations/", import.meta.url)).sort()) {
    await db.exec(read(`migrations/${file}`));
  }
  await db.exec(read("seed.sql"));
  for (const id of Object.values(users)) await db.query("insert into auth.users (id) values ($1)", [id]);
  await db.exec(`insert into restaurant_members (restaurant_id, user_id, role) values
    ('${A}', '${users.ownerA}', 'owner'), ('${B}', '${users.ownerB}', 'owner'), ('${A}', '${users.cookA}', 'kitchen')`);
  for (const [r, t, n] of [[A, "a4", 1], [B, "b4", 1]]) {
    await db.exec(`insert into orders (restaurant_id, table_id, order_number, total_paise, idempotency_key)
      values ('${r}', '${t}000000-0000-0000-0000-000000000000', ${n}, 2000, gen_random_uuid())`);
  }
});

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

test("orders are priced by the server and saved once", async () => {
  await db.exec(`insert into order_counters values ('${A}', (now() at time zone 'Asia/Kolkata')::date, 1)`);
  const token = (await db.query(`select qr_token from dining_tables where id = 'a4000000-0000-0000-0000-000000000000'`)).rows[0].qr_token;
  const V = "a3000000-0000-0000-0000-000000000000";
  const order = (total, key, variant = V, role = "service_role") =>
    as(null, `select place_order('demo-cafe', '${token}', '[{"variant_id":"${variant}","quantity":2}]', '', ${total}, '${key}') as o`, role);
  const key = (n) => `99999999-9999-4999-8999-99999999999${n}`;

  const first = (await order(4000, key(1))).rows[0].o;
  assert.deepEqual((await order(4000, key(1))).rows[0].o, first);
  assert.equal((await order(4000, key(2))).rows[0].o.number, first.number + 1);
  await assert.rejects(order(3000, key(3)), /price_changed/);
  await assert.rejects(order(28000, key(4), "b3000000-0000-0000-0000-000000000000"), /unavailable/);
  await db.exec("update menu_items set is_available = false where id = 'a2000000-0000-0000-0000-000000000000'");
  await assert.rejects(order(4000, key(5)), /unavailable/);
  await assert.rejects(order(4000, key(6), V, "anon"), /permission denied/);
  await assert.rejects(order(4000, key(7), V, "authenticated"), /permission denied/);
});
