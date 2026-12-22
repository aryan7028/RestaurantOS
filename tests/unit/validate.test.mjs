import { test } from "node:test";
import assert from "node:assert/strict";
import { validateItem } from "../../src/features/menu-admin/validate.ts";
import { rupeesToPaise } from "../../src/lib/money/parse.ts";
import { validateProfile } from "../../src/features/restaurant/validate.ts";

const form = (changes = {}) => {
  const data = new FormData();
  const values = { name: "Demo Café", address: "Sitabuldi, Nagpur", phone: "+91 98765 43210", openingHours: "9-10", accent: "#c2500a", ...changes };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

test("accepts a normal profile", () => assert.ok("data" in validateProfile(form())));
test("rejects bad input", () => {
  for (const bad of [{ name: "  " }, { name: "x".repeat(101) }, { phone: "call me" }, { accent: "red; }" }]) {
    assert.ok("error" in validateProfile(form(bad)), JSON.stringify(bad));
  }
});

test("turns rupees into exact paise", () => {
  assert.equal(rupeesToPaise("149.5"), 14950);
  assert.equal(rupeesToPaise("0.29"), 29);
  for (const bad of ["", "-5", "1e3", "12.345", "free"]) assert.equal(rupeesToPaise(bad), null, bad);
});

test("half and full items need both prices", () => {
  const data = new FormData();
  for (const [k, v] of Object.entries({ name: "Pakoda", foodType: "veg", categoryId: "c", hasSizes: "on", half: "70" })) data.set(k, v);
  assert.ok("error" in validateItem(data));
  data.set("full", "120");
  assert.deepEqual(validateItem(data).data.variants.map((v) => v.price_paise), [7000, 12000]);
});
