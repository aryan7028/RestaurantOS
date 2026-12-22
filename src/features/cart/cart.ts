import type { MenuCategory } from "../menu/types";

// A cart is just "how many of each variant": { "<variant id>": 2 }
// It holds no prices. The server will look those up itself when ordering.
export type Cart = Record<string, number>;

export function changeQuantity(cart: Cart, variantId: string, by: number): Cart {
  const next = { ...cart };
  const quantity = Math.min(20, Math.max(0, (cart[variantId] ?? 0) + by));
  if (quantity === 0) delete next[variantId];
  else next[variantId] = quantity;
  return next;
}

// Things that sold out or were removed since they were added simply drop off.
export function cartLines(cart: Cart, categories: MenuCategory[]) {
  return categories
    .flatMap((category) => category.items)
    .filter((item) => item.isAvailable)
    .flatMap((item) =>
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
