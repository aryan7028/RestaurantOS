import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// Browser client. Uses the publishable key and the logged-in person's session, so RLS applies.
export const createClient = () => createBrowserClient(supabaseUrl, supabaseKey);
