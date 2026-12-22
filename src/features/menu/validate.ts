export type CategoryForm = {
  name: string;
  sortOrder: number;
};

export type MenuItemForm = {
  categoryId: string;
  name: string;
  description: string;
  foodType: string;
  isAvailable: boolean;
};

export type ItemVariantForm = {
  menuItemId: string;
  name: string;
  pricePaise: number;
  sortOrder: number;
  isAvailable: boolean;
};

// Never trust form input: the server checks it even if the browser already did.
export function validateCategory(formData: FormData): { data: CategoryForm } | { error: string } {
  const name = String(formData.get("name") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder")) || 0;

  if (name.length < 1 || name.length > 60) {
    return { error: "Category name must be 1 to 60 characters." };
  }

  return { data: { name, sortOrder } };
}

export function validateMenuItem(formData: FormData): { data: MenuItemForm } | { error: string } {
  const categoryId = String(formData.get("categoryId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const foodType = String(formData.get("foodType") ?? "veg");
  const isAvailable = formData.get("isAvailable") === "on";

  if (!categoryId) return { error: "Please choose a category." };
  if (name.length < 1 || name.length > 100) {
    return { error: "Item name must be 1 to 100 characters." };
  }
  if (description.length > 500) {
    return { error: "Description must be 500 characters or fewer." };
  }
  if (foodType !== "veg" && foodType !== "non_veg" && foodType !== "egg") {
    return { error: "Choose a valid food type." };
  }

  return { data: { categoryId, name, description, foodType, isAvailable } };
}

export function validateItemVariant(formData: FormData): { data: ItemVariantForm } | { error: string } {
  const menuItemId = String(formData.get("menuItemId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const pricePaise = Number(formData.get("pricePaise"));
  const sortOrder = Number(formData.get("sortOrder")) || 0;
  const isAvailable = formData.get("isAvailable") === "on";

  if (!menuItemId) return { error: "Please choose a menu item." };
  if (name.length > 60) return { error: "Variant name must be 60 characters or fewer." };
  if (!Number.isFinite(pricePaise) || pricePaise < 0) {
    return { error: "Enter a valid price." };
  }

  return { data: { menuItemId, name, pricePaise, sortOrder, isAvailable } };
}