// Read-only check of your real Supabase project. Changes nothing and prints no keys.
// Run: npm run check
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;
let failed = 0;
const report = (ok, label, fix) => {
  console.log(`${ok ? "OK  " : "FAIL"} ${label}${ok ? "" : ` -> ${fix}`}`);
  if (!ok) failed++;
};

report(url && publicKey && secretKey, "all three keys are in .env.local", "fill them in, then run again");
if (!failed) {
  const options = { auth: { persistSession: false } };
  const anon = createClient(url, publicKey, options);
  const admin = createClient(url, secretKey, options);

  const restaurants = await admin.from("restaurants").select("slug");
  report(!restaurants.error, "the secret key can read restaurants", restaurants.error?.message);
  console.log(`     restaurants: ${restaurants.data?.map((r) => r.slug).join(", ") || "none"}`);

  for (const table of ["restaurants", "menu_items", "dining_tables", "orders"]) {
    const { data, error } = await anon.from(table).select("*").limit(1);
    report(Boolean(error) || data.length === 0, `strangers cannot read ${table}`, "re-run migration 0002");
  }

  const bucket = await admin.storage.getBucket("menu-images");
  report(Boolean(bucket.data?.public), "photo storage exists", "run migration 0004");

  for (const [name, label] of [["menu_items", "menu items"], ["dining_tables", "tables"]]) {
    const { count } = await admin.from(name).select("*", { count: "exact", head: true });
    console.log(`     ${label} saved: ${count ?? 0}`); // zero is normal for a new project
  }

  // A made-up table is refused by the function, which proves it is installed.
  const call = { p_slug: "no-such-place", p_token: "x", p_key: "00000000-0000-4000-8000-000000000000", p_items: [], p_note: "", p_expected_total: 0 };
  const server = await admin.rpc("place_order", call);
  report(server.error?.message === "table_not_found", "order function is installed", "run migration 0005");
  const stranger = await anon.rpc("place_order", call);
  report(Boolean(stranger.error) && stranger.error.message !== "table_not_found", "strangers cannot call the order function", "re-run migration 0005");

  const staffCall = { p_table_id: "00000000-0000-4000-8000-000000000000", p_key: call.p_key, p_items: [], p_note: "", p_expected_total: 0 };
  const outsider = await anon.rpc("place_staff_order", staffCall);
  report(Boolean(outsider.error) && outsider.error.code !== "PGRST202" && outsider.error.message !== "table_not_found", "staff orders: installed and closed to strangers", "run migration 0007");
}
console.log(failed ? `\n${failed} check(s) failed.` : "\nAll checks passed.");
process.exitCode = failed ? 1 : 0;
