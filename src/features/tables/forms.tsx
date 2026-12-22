"use client";

import { useKeptForm } from "@/features/images/use-kept-form";
import { addManyTables, addTable, renameTable } from "./actions";

function Message({ error, success }: { error?: string; success?: string }) {
  if (error) return <p role="alert" className="text-alert">{error}</p>;
  return success ? <p role="status" className="text-go">{success}</p> : null;
}

export function AddTableForms() {
  const { ref: manyRef, ...many } = useKeptForm(addManyTables, true);
  const { ref: oneRef, ...one } = useKeptForm(addTable, true);
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <form ref={manyRef} onSubmit={many.onSubmit} className="space-y-2">
        <label className="block font-semibold">
          Add tables 1 to
          <input name="count" type="number" required min={1} max={50} placeholder="10" className="field" />
        </label>
        <button disabled={many.busy} className="button-primary">Add tables</button>
        <Message error={many.error} success={many.success} />
      </form>
      <form ref={oneRef} onSubmit={one.onSubmit} className="space-y-2">
        <label className="block font-semibold">
          Or add one by name
          <input name="label" required maxLength={20} placeholder="Terrace 1" className="field" />
        </label>
        <button disabled={one.busy} className="button-primary">Add table</button>
        <Message error={one.error} success={one.success} />
      </form>
    </div>
  );
}

export function RenameTableForm({ id, label }: { id: string; label: string }) {
  const { ref, ...form } = useKeptForm(renameTable);
  return (
    <form ref={ref} onSubmit={form.onSubmit} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex gap-2">
        <input name="label" aria-label="Table name" defaultValue={label} required maxLength={20} className="field" />
        <button disabled={form.busy} className="button-primary">Rename</button>
      </div>
      <Message error={form.error} success={form.success} />
    </form>
  );
}
