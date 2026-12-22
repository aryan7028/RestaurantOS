import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type Role = "owner" | "manager" | "kitchen" | "waiter";

// The logged-in user's restaurant and role. One restaurant per user for now.
export async function getMembership() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  const { data, error } = await supabase
    .from("restaurant_members")
    .select("role, restaurants (id, slug, name, address, phone, opening_hours, theme, accepting_orders, logo_path, cover_path)")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) throw new Error("Could not load your restaurant.");
  if (!data?.restaurants) return null;

  // Supabase types a joined row loosely without generated types.
  const restaurant = data.restaurants as unknown as {
    id: string;
    slug: string;
    name: string;
    address: string | null;
    phone: string | null;
    opening_hours: { text?: string };
    theme: { accent?: string };
    accepting_orders: boolean;
    logo_path: string | null;
    cover_path: string | null;
  };
  return { supabase, role: data.role as Role, restaurant };
}

export const canManage = (role: Role) => role === "owner" || role === "manager";
