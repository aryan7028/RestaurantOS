import "server-only"; // the build fails if browser code ever imports this file
import { createClient } from "@supabase/supabase-js";
import { supabaseUrl } from "./env";

const secretKey = process.env.SUPABASE_SECRET_KEY ?? "";
export const isAdminConfigured = Boolean(supabaseUrl && secretKey);

// This client SKIPS Row Level Security. Every query made with it must filter by
// restaurant itself and select only what a customer may see.
export const createAdminClient = () =>
  createClient(supabaseUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });
