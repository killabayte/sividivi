import assert from "node:assert/strict";
import { test } from "node:test";
import { ahead, charge, dateOf, height, keys, level, names, numberOf, total, trend, turn, waves } from "../src/biorhythms/waves.ts";

const age = (born: string, day: string) => numberOf(day)! - numberOf(born)!;

test("days are counted by the calendar", () => {
  assert.equal(age("1988-12-29", "2026-12-30"), 13880);
  assert.equal(age("2024-02-28", "2024-03-01"), 2);
  assert.equal(age("2023-02-28", "2023-03-01"), 1);
  assert.equal(age("1900-02-28", "1900-03-01"), 1);
  // The clocks of Kyiv went forward and back between these.
  assert.equal(age("2026-03-28", "2026-03-30"), 2);
  assert.equal(age("2026-10-24", "2026-10-26"), 2);
  assert.equal(dateOf(numberOf("2024-02-29")!), "2024-02-29");
});

test("what is not a date has no number", () => {
  for (const wrong of ["", "2026", "2026-02-30", "2023-02-29", "2026-1-1", "30.12.2026", "2026-12-30T12:00"]) assert.equal(numberOf(wrong), undefined, wrong);
});

test("the waves begin in the middle and stand where they should", () => {
  for (const wave of names) {
    assert.equal(height(wave, 0), 0);
    assert.equal(height(wave, 40 * waves[wave]), 0);
    assert.equal(charge(wave, 0), 50);
  }
  // The first way down through the middle falls on these days, for the feelings exactly at midnight.
  for (const [wave, day] of [["body", 11], ["heart", 14], ["mind", 16]] as const) {
    assert.ok(height(wave, day) >= 0 && height(wave, day + 1) < 0, wave);
    assert.ok(height(wave, day - 1) > 0, wave);
  }
  assert.equal(charge("heart", 7), 100);
  assert.equal(charge("heart", 14), 50);
  assert.equal(charge("heart", 21), 0);
  // Born on 29 December 1988, on 30 December 2026: 11, 20 and 20 days into the waves.
  assert.deepEqual(names.map((wave) => charge(wave, 13880)), [57, 1, 19]);
  assert.equal(total(13880), 26);
});

test("the way to the next top or bottom", () => {
  assert.deepEqual(turn("heart", 0), { to: "top", days: 7 });
  assert.deepEqual(turn("heart", 7), { to: "top", days: 0 });
  assert.deepEqual(turn("heart", 8), { to: "bottom", days: 13 });
  assert.deepEqual(turn("heart", 21), { to: "bottom", days: 0 });
  assert.deepEqual(turn("heart", 22), { to: "top", days: 13 });
  // The number promised is the number of days it takes.
  for (const wave of names)
    for (let day = 0; day < 60; day++) {
      const { to, days } = turn(wave, day);
      assert.deepEqual(turn(wave, day + days), { to, days: 0 });
      if (days) assert.equal(height(wave, day + 0.5) > height(wave, day - 0.5), to === "top", `${wave} ${day}`);
    }
});

test("the texts follow the numbers", () => {
  // Born on 25 September 1991, on 28 December 2026.
  assert.deepEqual([total(12878), trend(12878)], [51, 1]);
  assert.deepEqual(keys(12878), { overall: "3Up", day: "llh", body: "lowUp", heart: "lowUp", mind: "top" });
  assert.deepEqual(ahead(12878), { overall: { days: 7, percent: 86 }, body: 1, heart: 1, mind: 7 });
  for (let age = 0; age < 23 * 28 * 33; age++) {
    const { overall, ...leaves } = ahead(age), way = keys(age).overall.slice(1), shift = total(age + 3) - total(age), gain = overall.percent - total(age);
    // The way of three days, told up to its turn.
    assert.equal(way, shift > 5 ? "Up" : shift < -5 ? "Down" : "Flat", `${age}`);
    assert.ok(way === "Flat" ? overall.days === 3 : gain / shift >= 1, `${age}`);
    let n = overall.days + 1;
    while (total(age + n) === overall.percent) n++;
    if (way !== "Flat") assert.ok((total(age + n) - overall.percent) * shift < 0, `${age}: the turn comes later`);
    if (way !== "Flat") assert.ok((overall.percent - total(age + overall.days - 1)) * shift > 0, `${age}: the turn came earlier`);
    assert.equal(overall.percent, total(age + overall.days));
    for (const wave of names) assert.notEqual(level(charge(wave, age + leaves[wave])), level(charge(wave, age)), `${wave} ${age}`);
  }
});
