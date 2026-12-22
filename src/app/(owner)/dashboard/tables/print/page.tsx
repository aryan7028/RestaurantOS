import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { PrintButton } from "@/features/tables/print-button";
import { isLocalAddress } from "@/features/tables/qr";
import { getTables, siteUrl } from "@/features/tables/queries";

export default function PrintPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10 print:max-w-none print:p-0">
      <Suspense fallback={<p>Preparing your codes...</p>}>
        <Cards />
      </Suspense>
    </main>
  );
}

async function Cards() {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;
  const result = await getTables();
  if (!result) return <p>This account cannot manage tables.</p>;

  return (
    <>
      <div className="mb-6 flex items-center gap-4 print:hidden">
        <Link href="/dashboard/tables" className="underline">Back to tables</Link>
        <PrintButton />
      </div>
      {isLocalAddress(siteUrl()) && (
        <p className="mb-6 text-alert print:hidden">These codes point to {siteUrl()}. Use them for testing only.</p>
      )}
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 print:grid-cols-3">
        {result.tables.filter((t) => t.isActive).map((table) => (
          <li key={table.id} className="break-inside-avoid border-2 border-dashed border-ink bg-white p-3 text-center font-slip text-black">
            <p className="text-sm font-bold">{result.restaurantName}</p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={table.qr} alt={`QR code for table ${table.label}`} className="w-full" />
            <p className="text-xl font-bold">TABLE {table.label}</p>
            <p className="text-sm">Scan to order</p>
          </li>
        ))}
      </ul>
    </>
  );
}
