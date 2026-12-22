export type RestaurantProfile = {
  name: string;
  address: string;
  phone: string;
  openingHours: string;
  accent: string;
  acceptingOrders: boolean;
};

// Never trust form input: the server checks it even if the browser already did.
export function validateProfile(formData: FormData): { data: RestaurantProfile } | { error: string } {
  const text = (key: string) => String(formData.get(key) ?? "").trim();
  const data: RestaurantProfile = {
    name: text("name"),
    address: text("address"),
    phone: text("phone"),
    openingHours: text("openingHours"),
    accent: text("accent"),
    acceptingOrders: formData.get("acceptingOrders") === "on",
  };
  if (data.name.length < 1 || data.name.length > 100) return { error: "Name must be 1 to 100 characters." };
  if (data.address.length > 300) return { error: "Address must be 300 characters or fewer." };
  if (data.phone && !/^\+?[0-9 -]{7,20}$/.test(data.phone)) return { error: "Enter a valid phone number." };
  if (data.openingHours.length > 200) return { error: "Opening hours must be 200 characters or fewer." };
  if (!/^#[0-9a-fA-F]{6}$/.test(data.accent)) return { error: "Choose a valid accent colour." };
  return { data };
}
