import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, chosenDate, summarise, todayInIndia } from "../../src/features/history/summary.ts";

const order = (status, totalPaise, items = []) => ({ status, totalPaise, items });

test("only served orders count as sales", () => {
  const chai = { name: "Chai", quantity: 2 };
  const result = summarise([order("served", 3000, [chai]), order("served", 1500, [chai]), order("new", 500), order("cancelled", 9999, [chai])]);
  assert.equal(result.servedPaise, 4500);
  assert.equal(result.servedCount, 2);
  assert.equal(result.openPaise, 500);
  assert.equal(result.rejectedCount, 1);
  assert.deepEqual(result.topItems, [["Chai", 4]]);
});
test("the day changes at midnight in India", () => {
  assert.equal(todayInIndia(Date.parse("2026-12-23T18:29:00Z")), "2026-12-23");
  assert.equal(todayInIndia(Date.parse("2026-12-23T18:31:00Z")), "2026-12-24");
});
test("dates from the address bar are checked", () => {
  assert.equal(chosenDate("2026-12-01", "2026-12-23"), "2026-12-01");
  for (const bad of ["2027-01-01", "2026-02-30", "2026-99-99", "x", undefined]) assert.equal(chosenDate(bad, "2026-12-23"), "2026-12-23");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});
