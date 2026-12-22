import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

const supabaseSecretKey = process.env.SUPABASE_SECRET_KEY ?? "";

// Server-only admin client using the service role key. Bypasses Row Level Security.
// Only used in server components and server actions — never in the browser.
export function createAdminClient() {
  if (!supabaseSecretKey) {
    throw new Error("Supabase secret key is not configured. Add SUPABASE_SECRET_KEY to .env.local.");
  }
  return createClient(supabaseUrl, supabaseSecretKey);
}