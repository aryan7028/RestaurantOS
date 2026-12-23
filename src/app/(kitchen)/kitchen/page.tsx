import { connection } from "next/server";
import { Suspense } from "react";
import { KitchenBoard } from "@/features/orders/kitchen-board";
import { getOpenOrders } from "@/features/orders/queries";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function KitchenPage() {
  return (
    <Suspense fallback={<p className="room p-6">Loading orders...</p>}>
      <Kitchen />
    </Suspense>
  );
}

async function Kitchen() {
  await connection();
  if (!isSupabaseConfigured) return <p className="room p-6">Supabase is not set up yet.</p>;
  const result = await getOpenOrders();
  if (!result) return <p className="room p-6">This account does not belong to a restaurant.</p>;
  return <KitchenBoard restaurantId={result.restaurantId} restaurantName={result.restaurantName} initial={result.tickets} />;
}
