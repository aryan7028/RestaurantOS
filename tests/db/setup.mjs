// A throwaway database with the real migrations and sample data, shared by the tests.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

export const db = new PGlite();
export const A = "a0000000-0000-0000-0000-000000000000";
export const B = "b0000000-0000-0000-0000-000000000000";
export const users = { ownerA: "11111111-1111-1111-1111-111111111111", ownerB: "22222222-2222-2222-2222-222222222222", cookA: "33333333-3333-3333-3333-333333333333", stranger: "44444444-4444-4444-4444-444444444444" };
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
export async function as(user, sql, role = "authenticated") {
  await db.query("select set_config('test.user_id', $1, false)", [user ?? ""]);
  await db.exec(`set role ${role}`);
  try {
    return await db.query(sql);
  } finally {
    await db.exec("reset role");
  }
}

export async function setup() {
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
}
