// Shows WHY a login fails. Run:  node --env-file=.env.local check-login.mjs
import { createClient } from "@supabase/supabase-js";
import { createInterface } from "node:readline/promises";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.log("PROBLEM: the URL or publishable key is missing from .env.local");
  process.exit(1);
}
console.log("Project URL:", url);
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) {
  console.log("WARNING: the URL should look like https://abcdefgh.supabase.co with nothing after it");
}
if (key.startsWith("sb_secret_")) console.log("WARNING: that is the SECRET key. Use the publishable key.");

const input = createInterface({ input: process.stdin, output: process.stdout });
const email = (await input.question("Email: ")).trim();
const password = await input.question("Password (visible as you type): ");
input.close();

const supabase = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await supabase.auth.signInWithPassword({ email, password });
if (error) {
  console.log("LOGIN FAILED:", error.message, `(code: ${error.code ?? "none"}, status: ${error.status ?? "none"})`);
} else {
  console.log("Login works.");
  const result = await supabase.from("restaurant_members").select("role, restaurants (name)").eq("user_id", data.user.id);
  if (result.error) console.log("DATABASE ERROR:", result.error.message);
  else if (result.data.length === 0) console.log("PROBLEM: this user is not linked to a restaurant. Run supabase/make-owner.sql.");
  else console.log("Linked:", result.data.map((row) => `${row.role} of ${row.restaurants?.name}`).join(", "));
}