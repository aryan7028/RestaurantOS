"use client";

import { useState } from "react";
import { useKeptForm } from "@/features/images/use-kept-form";
import { updateRestaurant } from "./actions";
import type { RestaurantProfile } from "./validate";

export function ProfileForm({ initial }: { initial: RestaurantProfile }) {
  const { ref, ...form } = useKeptForm(updateRestaurant);
  const [values, setValues] = useState(initial);
  const set = (key: keyof RestaurantProfile, value: string | boolean) =>
    setValues((current) => ({ ...current, [key]: value }));

  return (
    <form ref={ref} onSubmit={form.onSubmit} className="space-y-4">
      <label className="block font-semibold">
        Restaurant name
        <input name="name" required maxLength={100} value={values.name} onChange={(e) => set("name", e.target.value)} className="field" />
      </label>
      <label className="block font-semibold">
        Address
        <textarea name="address" maxLength={300} rows={2} value={values.address} onChange={(e) => set("address", e.target.value)} className="field" />
      </label>
      <label className="block font-semibold">
        Phone
        <input name="phone" type="tel" maxLength={20} value={values.phone} onChange={(e) => set("phone", e.target.value)} className="field" />
      </label>
      <label className="block font-semibold">
        Opening hours
        <input name="openingHours" maxLength={200} placeholder="Mon to Sun, 9 am to 10 pm" value={values.openingHours} onChange={(e) => set("openingHours", e.target.value)} className="field" />
      </label>
      <label className="flex items-center gap-3 font-semibold">
        Menu accent colour
        <input name="accent" type="color" value={values.accent} onChange={(e) => set("accent", e.target.value)} className="h-11 w-16" />
      </label>
      <label className="flex min-h-11 items-center gap-3 font-semibold">
        <input name="acceptingOrders" type="checkbox" checked={values.acceptingOrders} onChange={(e) => set("acceptingOrders", e.target.checked)} className="h-5 w-5" />
        Accepting orders
      </label>
      {[["logo", "Logo"], ["cover", "Cover photo"]].map(([name, label]) => (
        <label key={name} className="block font-semibold">
          {label} (choose a file to replace it)
          <input type="file" name={name} accept="image/jpeg,image/png,image/webp" className="field" />
        </label>
      ))}
      {form.error && <p role="alert" className="text-alert">{form.error}</p>}
      {form.success && <p role="status" className="text-go">{form.success}</p>}
      <button type="submit" disabled={form.busy} className="button-primary">
        {form.busy ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}
