"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import type { Status } from "./types";

// The secret token from placing the order is the only way to read its status.
export async function getOrderStatus(token: string): Promise<Status | null> {
  if (typeof token !== "string" || !/^[0-9a-f]{32}$/.test(token)) return null;
  const { data } = await createAdminClient().from("orders").select("status").eq("public_token", token).maybeSingle();
  return (data?.status as Status | undefined) ?? null;
}
