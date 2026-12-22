import { rupeesToPaise } from "../../lib/money/parse.ts";

export function validateItem(formData: FormData) {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const name = text("name");
  const description = text("description");
  const foodType = text("foodType");
  const categoryId = text("categoryId");

  if (name.length < 1 || name.length > 100) return { error: "Item name must be 1 to 100 characters." };
  if (description.length > 300) return { error: "Description must be 300 characters or fewer." };
  if (!["veg", "non_veg", "egg"].includes(foodType)) return { error: "Choose veg, non-veg or egg." };
  if (!categoryId) return { error: "Choose a category." };

  const sizes = formData.get("hasSizes") === "on" ? [["Half", "half"], ["Full", "full"]] : [["", "price"]];
  const variants = [];
  for (const [index, [label, field]] of sizes.entries()) {
    const paise = rupeesToPaise(text(field));
    if (paise === null) return { error: "Enter prices as numbers, such as 120 or 149.50." };
    variants.push({ name: label, price_paise: paise, sort_order: index });
  }
  return { data: { name, description, foodType, categoryId, variants } };
}
