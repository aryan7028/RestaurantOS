import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

// Acts as the logged-in user, using only the publishable key.
export const createClient = () => createBrowserClient(supabaseUrl, supabaseKey);
