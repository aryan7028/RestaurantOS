import { connection } from "next/server";
import { Suspense } from "react";
import { getStaffMenu } from "@/features/staff/queries";
import { OrderPad } from "@/features/staff/order-pad";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function StaffPage() {
  return (
    <Suspense fallback={<p className="room p-6">Loading the menu...</p>}>
      <Staff />
    </Suspense>
  );
}

async function Staff() {
  await connection();
  if (!isSupabaseConfigured) return <p className="room p-6">Supabase is not set up yet.</p>;
  const menu = await getStaffMenu();
  if (!menu) return <p className="room p-6">This account cannot take orders.</p>;
  return <OrderPad {...menu} />;
}
