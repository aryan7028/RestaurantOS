import { menuItems } from "@/features/menu/mock-menu";

// A cart is just "how many of each variant": { "samosa": 2 }
export type Cart = Record<string, number>;

export function changeQuantity(cart: Cart, variantId: string, by: number): Cart {
  const next = { ...cart };
  const quantity = Math.min(20, Math.max(0, (cart[variantId] ?? 0) + by));
  if (quantity === 0) delete next[variantId];
  else next[variantId] = quantity;
  return next;
}

export function cartLines(cart: Cart) {
  return menuItems.flatMap((item) =>
    item.variants
      .filter((variant) => cart[variant.id])
      .map((variant) => ({
        id: variant.id,
        label: variant.name ? `${item.name} (${variant.name})` : item.name,
        quantity: cart[variant.id],
        totalPaise: variant.pricePaise * cart[variant.id],
      })),
  );
}
