import assert from "node:assert/strict";
import { test } from "node:test";
import { isLocalAddress, tableUrl } from "../../src/features/tables/qr.ts";
import { tableLabels, validateLabel } from "../../src/features/tables/validate.ts";

test("table address carries the slug and token", () => {
  assert.equal(tableUrl("https://x.example/", "demo-cafe", "abc"), "https://x.example/menu/demo-cafe?t=abc");
});
test("local addresses are flagged before printing", () => {
  assert.ok(isLocalAddress("http://localhost:3000"));
  assert.ok(isLocalAddress("http://192.168.1.4:3000"));
  assert.ok(!isLocalAddress("https://x.vercel.app"));
});
test("table names and counts are checked", () => {
  assert.deepEqual(tableLabels("3").labels, ["01", "02", "03"]);
  assert.ok(tableLabels("0").error);
  assert.ok(tableLabels("51").error);
  assert.ok(tableLabels("2.5").error);
  assert.ok(validateLabel("  ").error);
  assert.equal(validateLabel(" Terrace 1 ").label, "Terrace 1");
});
