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
    <>
      <h1 className="page-title mb-8">Tables and QR codes</h1>
      <Suspense fallback={<p>Loading your tables...</p>}>
        <Tables />
      </Suspense>
    </>
  );
}

async function Tables() {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;
  const result = await getTables();
  if (!result) return <p>This account cannot manage tables.</p>;

  return (
    <div className="space-y-6">
      {isLocalAddress(siteUrl()) && (
        <p className="rounded-md border border-alert p-4 text-alert">
          Do not print these yet. They point to {siteUrl()}, which customers cannot open.
          Set SITE_URL to your published address first.
        </p>
      )}
      <div className="card">
        <AddTableForms />
      </div>
      {result.tables.length > 0 && (
        <Link href="/dashboard/tables/print" className="button-primary inline-flex items-center">Print all codes</Link>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {result.tables.map((table) => (
          <li key={table.id} className="card">
            <div className="flex flex-wrap items-start gap-4">
              {/* A generated SVG, so a plain img is right. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={table.qr} alt={`QR code for table ${table.label}`} className="h-24 w-24 rounded bg-white p-1" />
              <div className="flex-1">
                <p className="font-serif text-2xl">Table {table.label}{!table.isActive && " (off)"}</p>
                <a href={table.qr} download={`table-${table.label}.svg`} className="inline-flex min-h-11 items-center underline">
                  Download code
                </a>
              </div>
              <form action={setTableActive}>
                <input type="hidden" name="id" value={table.id} />
                <input type="hidden" name="active" value={String(!table.isActive)} />
                <button className="button-quiet">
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
                  <button className="button-danger">Yes, make a new code</button>
                </form>
              </details>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}
