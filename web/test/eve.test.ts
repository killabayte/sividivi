import assert from "node:assert/strict";
import { test } from "node:test";
import { isEve } from "../src/runes/eve.ts";

test("New Year's Eve lasts from 31 December to 14 January", () => {
  for (const day of ["2026-12-31", "2027-01-01", "2027-01-09", "2027-01-10", "2027-01-14", "2031-12-31"]) assert.equal(isEve(day), true, day);
  for (const day of ["2026-12-30", "2027-01-15", "2027-01-20", "2027-01-31", "2027-02-01", "2027-10-12", "2027-12-13"]) assert.equal(isEve(day), false, day);
});
