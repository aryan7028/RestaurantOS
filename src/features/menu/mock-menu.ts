// MOCK DATA. Replaced by database queries at milestone 7.
export type Variant = { id: string; name: string; pricePaise: number };
export type MenuItem = {
  id: string;
  category: Category;
  name: string;
  note: string;
  isVeg: boolean;
  isAvailable: boolean;
  variants: Variant[];
};

export const categories = ["Snacks", "Mains", "Drinks"] as const;
export type Category = (typeof categories)[number];

const single = (id: string, pricePaise: number): Variant[] => [{ id, name: "", pricePaise }];
const halfFull = (id: string, half: number, full: number): Variant[] => [
  { id: `${id}-half`, name: "Half", pricePaise: half },
  { id: `${id}-full`, name: "Full", pricePaise: full },
];

export const menuItems: MenuItem[] = [
  { id: "poha", category: "Snacks", name: "Tarri Poha", note: "Spicy gravy on top", isVeg: true, isAvailable: true, variants: single("poha", 4000) },
  { id: "samosa", category: "Snacks", name: "Samosa", note: "Per piece", isVeg: true, isAvailable: true, variants: single("samosa", 2000) },
  { id: "pakoda", category: "Snacks", name: "Paneer Pakoda", note: "With green chutney", isVeg: true, isAvailable: true, variants: halfFull("pakoda", 7000, 12000) },
  { id: "vada", category: "Snacks", name: "Sabudana Vada", note: "Plate of 4", isVeg: true, isAvailable: false, variants: single("vada", 6000) },
  { id: "paneer", category: "Mains", name: "Paneer Butter Masala", note: "Medium spicy", isVeg: true, isAvailable: true, variants: halfFull("paneer", 13000, 22000) },
  { id: "saoji", category: "Mains", name: "Saoji Chicken", note: "Very spicy", isVeg: false, isAvailable: true, variants: halfFull("saoji", 18000, 32000) },
  { id: "roti", category: "Mains", name: "Butter Roti", note: "Per piece", isVeg: true, isAvailable: true, variants: single("roti", 2000) },
  { id: "chai", category: "Drinks", name: "Cutting Chai", note: "Half glass", isVeg: true, isAvailable: true, variants: single("chai", 1500) },
  { id: "lassi", category: "Drinks", name: "Sweet Lassi", note: "Chilled", isVeg: true, isAvailable: true, variants: single("lassi", 6000) },
];
