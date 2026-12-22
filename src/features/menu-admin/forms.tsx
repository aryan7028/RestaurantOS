"use client";

import { useState } from "react";
import { useKeptForm } from "@/features/images/use-kept-form";
import { addCategory, deleteCategory, renameCategory, saveItem } from "./actions";

export type AdminItem = {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  foodType: string;
  prices: { name: string; rupees: string }[];
};
type Category = { id: string; name: string };

function Message({ error, success }: { error?: string; success?: string }) {
  if (error) return <p role="alert" className="text-alert">{error}</p>;
  return success ? <p role="status" className="text-go">{success}</p> : null;
}

export function AddCategoryForm() {
  const { ref, ...form } = useKeptForm(addCategory, true);
  return (
    <form ref={ref} onSubmit={form.onSubmit} className="space-y-2">
      <label className="block font-semibold">
        New category
        <input name="name" required maxLength={60} placeholder="Snacks" className="field" />
      </label>
      <button disabled={form.busy} className="button-primary">Add category</button>
      <Message error={form.error} success={form.success} />
    </form>
  );
}

export function EditCategory({ category }: { category: Category }) {
  const { ref: renameRef, ...rename } = useKeptForm(renameCategory);
  const { ref: removeRef, ...remove } = useKeptForm(deleteCategory);
  return (
    <details>
      <summary className="min-h-11 cursor-pointer py-2 text-sm underline">Rename or delete</summary>
      <form ref={renameRef} onSubmit={rename.onSubmit} className="flex items-end gap-2">
        <input type="hidden" name="id" value={category.id} />
        <input name="name" aria-label="Category name" defaultValue={category.name} required maxLength={60} className="field" />
        <button disabled={rename.busy} className="button-primary">Rename</button>
      </form>
      <Message error={rename.error} success={rename.success} />
      <form ref={removeRef} onSubmit={remove.onSubmit}>
        <input type="hidden" name="id" value={category.id} />
        <button disabled={remove.busy} className="min-h-11 text-alert underline">Delete category</button>
      </form>
      <Message error={remove.error} />
    </details>
  );
}

export function ItemForm({ categories, item }: { categories: Category[]; item?: AdminItem }) {
  const { ref, ...form } = useKeptForm(saveItem, !item);
  const [hasSizes, setHasSizes] = useState(item ? item.prices.some((p) => p.name !== "") : false);
  const price = (name: string) => item?.prices.find((p) => p.name === name)?.rupees ?? "";

  return (
    <form ref={ref} onSubmit={form.onSubmit} className="space-y-3">
      <input type="hidden" name="itemId" value={item?.id ?? ""} />
      <label className="block font-semibold">
        Category
        <select name="categoryId" defaultValue={item?.categoryId ?? categories[0]?.id} className="field">
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="block font-semibold">
        Item name
        <input name="name" required maxLength={100} defaultValue={item?.name} className="field" />
      </label>
      <label className="block font-semibold">
        Description
        <input name="description" maxLength={300} defaultValue={item?.description} className="field" />
      </label>
      <label className="block font-semibold">
        Type
        <select name="foodType" defaultValue={item?.foodType ?? "veg"} className="field">
          <option value="veg">Veg</option>
          <option value="non_veg">Non-veg</option>
          <option value="egg">Egg</option>
        </select>
      </label>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input type="checkbox" name="hasSizes" checked={hasSizes} onChange={(e) => setHasSizes(e.target.checked)} className="h-5 w-5" />
        Has half and full portions
      </label>
      <div className="flex gap-3">
        {(hasSizes ? [["half", "Half price (₹)", "Half"], ["full", "Full price (₹)", "Full"]] : [["price", "Price (₹)", ""]]).map(([field, label, size]) => (
          <label key={field} className="block flex-1 font-semibold">
            {label}
            <input name={field} required inputMode="decimal" defaultValue={price(size)} className="field" />
          </label>
        ))}
      </div>
      <label className="block font-semibold">
        Photo (optional)
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" className="field" />
      </label>
      <button disabled={form.busy} className="button-primary">
        {form.busy ? "Saving..." : item ? "Save item" : "Add item"}
      </button>
      <Message error={form.error} success={form.success} />
    </form>
  );
}
