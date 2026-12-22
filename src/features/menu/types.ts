export type Variant = { id: string; name: string; pricePaise: number };
export type MenuItem = {
  id: string;
  name: string;
  description: string;
  foodType: "veg" | "non_veg" | "egg";
  isAvailable: boolean;
  imageUrl: string | null;
  variants: Variant[];
};
export type MenuCategory = { id: string; name: string; items: MenuItem[] };
