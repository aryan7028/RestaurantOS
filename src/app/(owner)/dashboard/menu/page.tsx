import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { imageUrl } from "@/features/images/upload";
import { removeItem, setAvailability } from "@/features/menu-admin/actions";
import { AddCategoryForm, EditCategory, ItemForm, type AdminItem } from "@/features/menu-admin/forms";
import { getMenu } from "@/features/menu-admin/queries";
import { formatRupees } from "@/lib/money/format";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function MenuAdminPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <Link href="/dashboard" className="underline">Back to dashboard</Link>
      <h1 className="mt-3 mb-6 text-3xl font-bold">Menu</h1>
      <Suspense fallback={<p>Loading your menu...</p>}>
        <Menu />
      </Suspense>
    </main>
  );
}

async function Menu() {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;
  const categories = await getMenu();
  if (!categories) return <p>This account cannot manage a menu.</p>;
  const options = categories.map(({ id, name }) => ({ id, name }));

  return (
    <div className="space-y-10">
      <AddCategoryForm />
      {options.length > 0 && (
        <details className="rounded-md border border-ink/20 p-4">
          <summary className="min-h-11 cursor-pointer text-lg font-bold">Add an item</summary>
          <ItemForm categories={options} />
        </details>
      )}
      {categories.map((category) => (
        <section key={category.id}>
          <h2 className="text-xl font-bold">{category.name}</h2>
          <EditCategory key={category.name} category={category} />
          {category.items.length === 0 && <p className="text-sm">No items yet.</p>}
          <ul className="divide-y divide-ink/15">
            {category.items.map((item) => (
              <li key={item.id} className="py-4">
                <div className="flex gap-3">
                  {item.imagePath && (
                    // Already resized before upload, so a plain img is enough.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(item.imagePath)} alt="" className="h-16 w-16 rounded-md object-cover" />
                  )}
                  <div className="flex-1">
                    <p className="font-semibold">{item.name}{!item.isAvailable && " (sold out)"}</p>
                    <p className="text-sm">
                      {item.variants.map((v) => `${v.name} ${formatRupees(v.pricePaise)}`.trim()).join(" · ")}
                    </p>
                  </div>
                  <form action={setAvailability}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="available" value={String(!item.isAvailable)} />
                    <button className="min-h-11 rounded-md border border-ink px-3 text-sm font-semibold">
                      {item.isAvailable ? "Mark sold out" : "Mark available"}
                    </button>
                  </form>
                </div>
                <details>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm underline">Edit</summary>
                  <ItemForm categories={options} item={toForm(category.id, item)} />
                  <details className="mt-3">
                    <summary className="min-h-11 cursor-pointer py-2 text-sm text-alert">Remove from menu</summary>
                    <form action={removeItem}>
                      <input type="hidden" name="id" value={item.id} />
                      <button className="min-h-11 rounded-md bg-alert px-4 font-semibold text-white">Yes, remove {item.name}</button>
                    </form>
                  </details>
                </details>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

type Item = NonNullable<Awaited<ReturnType<typeof getMenu>>>[number]["items"][number];
function toForm(categoryId: string, item: Item): AdminItem {
  return {
    id: item.id,
    categoryId,
    name: item.name,
    description: item.description,
    foodType: item.foodType,
    prices: item.variants.map((v) => ({ name: v.name, rupees: String(v.pricePaise / 100) })),
  };
}
