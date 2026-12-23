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
    <>
      <h1 className="page-title mb-8">Menu</h1>
      <Suspense fallback={<p>Loading your menu...</p>}>
        <Menu />
      </Suspense>
    </>
  );
}

async function Menu() {
  await connection();
  if (!isSupabaseConfigured) return <p>Supabase is not set up yet.</p>;
  const categories = await getMenu();
  if (!categories) return <p>This account cannot manage a menu.</p>;
  const options = categories.map(({ id, name }) => ({ id, name }));

  return (
    <div className="space-y-6">
      <div className="card">
        <AddCategoryForm />
      </div>
      {options.length > 0 && (
        <details className="card">
          <summary className="min-h-11 cursor-pointer font-serif text-2xl">Add an item</summary>
          <ItemForm categories={options} />
        </details>
      )}
      {categories.map((category) => (
        <section key={category.id} className="card">
          <h2 className="section-title">{category.name}</h2>
          <EditCategory key={category.name} category={category} />
          {category.items.length === 0 && <p className="text-sm">No items yet.</p>}
          <ul className="divide-y divide-line">
            {category.items.map((item) => (
              <li key={item.id} className="py-4">
                <div className="flex gap-3">
                  {item.imagePath && (
                    // Already resized before upload, so a plain img is enough.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={imageUrl(item.imagePath)} alt="" className="h-16 w-16 rounded-full object-cover" />
                  )}
                  <div className="min-w-0 flex-1 break-words">
                    <p className="font-serif text-xl">{item.name}{!item.isAvailable && " (sold out)"}</p>
                    <p className="text-sm">
                      {item.variants.map((v) => `${v.name} ${formatRupees(v.pricePaise)}`.trim()).join(" · ")}
                    </p>
                  </div>
                  <form action={setAvailability}>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="available" value={String(!item.isAvailable)} />
                    <button className="button-quiet">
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
                      <button className="button-danger">Yes, remove {item.name}</button>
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
