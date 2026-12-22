import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { replaceCode, setTableActive } from "@/features/tables/actions";
import { AddTableForms, RenameTableForm } from "@/features/tables/forms";
import { isLocalAddress } from "@/features/tables/qr";
import { getTables, siteUrl } from "@/features/tables/queries";

export default function TablesPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/dashboard" className="underline">Back to dashboard</Link>
      <h1 className="mt-3 mb-6 text-3xl font-bold">Tables and QR codes</h1>
      <Suspense fallback={<p>Loading your tables...</p>}>
        <Tables />
      </Suspense>
    </main>
  );
}

async function Tables() {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;
  const result = await getTables();
  if (!result) return <p>This account cannot manage tables.</p>;

  return (
    <div className="space-y-8">
      {isLocalAddress(siteUrl()) && (
        <p className="rounded-md border border-alert p-4 text-alert">
          Do not print these yet. They point to {siteUrl()}, which customers cannot open.
          Set SITE_URL to your published address first.
        </p>
      )}
      <AddTableForms />
      {result.tables.length > 0 && (
        <Link href="/dashboard/tables/print" className="button-primary inline-flex items-center">Print all codes</Link>
      )}
      <ul className="divide-y divide-ink/15">
        {result.tables.map((table) => (
          <li key={table.id} className="py-4">
            <div className="flex gap-4">
              {/* A generated SVG, so a plain img is right. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={table.qr} alt={`QR code for table ${table.label}`} className="h-24 w-24" />
              <div className="flex-1">
                <p className="text-lg font-bold">Table {table.label}{!table.isActive && " (off)"}</p>
                <a href={table.qr} download={`table-${table.label}.svg`} className="inline-flex min-h-11 items-center underline">
                  Download code
                </a>
              </div>
              <form action={setTableActive}>
                <input type="hidden" name="id" value={table.id} />
                <input type="hidden" name="active" value={String(!table.isActive)} />
                <button className="min-h-11 rounded-md border border-ink px-3 text-sm font-semibold">
                  {table.isActive ? "Turn off" : "Turn on"}
                </button>
              </form>
            </div>
            <details>
              <summary className="min-h-11 cursor-pointer py-2 text-sm underline">Edit</summary>
              <RenameTableForm key={table.label} id={table.id} label={table.label} />
              <p className="mt-3 text-sm break-all">Opens: {table.url}</p>
              <details>
                <summary className="min-h-11 cursor-pointer py-2 text-sm text-alert">Make a new code</summary>
                <p className="mb-2 text-sm">The printed code on this table will stop working.</p>
                <form action={replaceCode}>
                  <input type="hidden" name="id" value={table.id} />
                  <button className="min-h-11 rounded-md bg-alert px-4 font-semibold text-white">Yes, make a new code</button>
                </form>
              </details>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
