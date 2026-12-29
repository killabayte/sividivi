import assert from "node:assert/strict";
import { test } from "node:test";
import { below, cast, newYear, today } from "../src/runes/draw.ts";
import { canReverse, ids } from "../src/runes/runes.ts";

test("25,000 casts repeat no rune, put each one everywhere equally often and turn half of them upside down", () => {
  const seen = ids.map(() => new Map(ids.map((id) => [id, 0])));
  const reversed = new Map(ids.map((id) => [id, 0]));
  for (let i = 0; i < 25_000; i++) {
    const bag = cast();
    assert.equal(new Set(bag.map(({ rune }) => rune)).size, 25);
    bag.forEach((stone, place) => {
      seen[place]!.set(stone.rune, seen[place]!.get(stone.rune)! + 1);
      reversed.set(stone.rune, reversed.get(stone.rune)! + Number(stone.reversed));
    });
  }
  // 1,000 are expected. 20% off is more than six standard deviations: a fair draw fails here less than once in a million runs.
  for (const place of seen) for (const [id, times] of place) assert.ok(Math.abs(times - 1000) < 200, `${id}: ${times}`);
  // Also more than six standard deviations. A rune that looks the same upside down is never called reversed.
  assert.deepEqual(ids.filter((id) => !canReverse(id)), ["gebo", "hagalaz", "naudiz", "isa", "jera", "eihwaz", "sowilo", "ingwaz", "dagaz", "blank"]);
  for (const [id, times] of reversed) assert.ok(canReverse(id) ? Math.abs(times - 12_500) < 500 : times === 0, `${id}: ${times}`);
});

test("numbers past the last full run are thrown away", () => {
  const words = [2 ** 32 - 1, 2 ** 32 - 16, 2 ** 32 - 17];
  assert.equal(below(24, () => words.shift()!), 23);
  assert.equal(words.length, 0);
});

test("the day changes at midnight of the device", () => {
  assert.equal(today(new Date(2026, 11, 31, 23, 59, 59)), "2026-12-31");
  assert.equal(today(new Date(2027, 0, 1)), "2027-01-01");
});

test("the New Year table stands from 31 December to 14 January, midnight between the years included", () => {
  for (const day of ["2026-12-31", "2027-01-01", "2027-01-14"]) assert.equal(newYear(day), 2027, day);
  for (const day of ["2026-12-30", "2027-01-15", "2027-06-01"]) assert.equal(newYear(day), undefined, day);
});
