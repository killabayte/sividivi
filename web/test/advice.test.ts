import assert from "node:assert/strict";
import { test } from "node:test";
import { isFree, read } from "../src/biorhythms/advice.ts";
import { numberOf, total } from "../src/biorhythms/waves.ts";
import { advice as texts, words } from "../src/biorhythms/words.ts";
import { languages, order } from "../src/language.ts";

test("free days", () => {
  const free = (date: string) => isFree(numberOf(date)!);
  assert.deepEqual(["2027-01-01", "2027-01-02", "2027-01-03", "2027-01-04", "1969-12-28", "1969-12-29"].map(free), [true, true, true, false, true, false]);
});

const parts = ["title", "text", "body", "heart", "mind", "deed"] as const;
/** The three waves meet again after so many days, and the texts change with the day. */
const all = 23 * 28 * 33;
const short = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
const [saturday, monday] = [2, 4];

test("every day of a life has its words, on a working day and on a free one, and every text has its day", () => {
  const names = new Set<string>();
  /** The same texts, but each of them says only its own name. */
  const name = (value: unknown, path: string): unknown => {
    if (typeof value === "object") return Object.fromEntries(Object.entries(value!).map(([key, inner]) => [key, key === "when" ? inner : name(inner, `${path}/${key}`)]));
    names.add(path);
    return path;
  };
  const { moments, ...rest } = texts.en;
  // Lists stay lists.
  const named = { moments, ...JSON.parse(JSON.stringify(name(rest, "")), (_, value) => (value && typeof value === "object" && "0" in value ? Object.values(value) : value)) } as typeof texts.en;
  const said = new Set<string>();
  for (let age = 0; age < all; age++)
    for (const day of [monday, saturday]) {
      const page = read(named, age, day, short);
      for (const part of parts) for (const one of page[part].split(" ")) said.add(one);
    }
  assert.deepEqual([...names].filter((one) => !said.has(one)), []);
  assert.deepEqual([...said].filter((one) => !names.has(one)), []);
});

test("a text names the day and the charge that are to come", () => {
  // Born on 25 September 1991, on Monday, 28 December 2026: a week later there will be 86, the feelings leave their low level tomorrow.
  const { text, heart } = read(texts.en, 12878, numberOf("2026-12-28")!, short);
  assert.match(text, /by 4 January your charge will be up to 86%/);
  assert.match(heart, /tomorrow/);
  // On the day a reader finds behind the words there is the promised charge, whatever day of the week it is today.
  const long = new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" });
  const calendars = Array.from({ length: 7 }, (_, start) => Array.from({ length: 40 }, (_, n) => (n === 1 ? "tomorrow" : (n < 7 ? long : short).format((start + n) * 864e5))));
  for (let age = 0; age < all; age++)
    for (const [start, days] of calendars.entries()) {
      const { text } = read(texts.en, age, start, short), named = text.match(/tomorrow|(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day|\d+ [A-Z][a-z]+/g)!.at(-1)!, n = days.indexOf(named);
      if (n < 1 || Number(text.match(/(\d+)%/)![1]) !== total(age + n)) assert.fail(`${age}, ${days[0]}: ${text}`);
    }
});

test("no two days running say the same, whatever day of the week it is", () => {
  for (const language of order) {
    const advice = texts[language], short = new Intl.DateTimeFormat(language === "en" ? "en-GB" : languages[language].tag, { day: "numeric", month: "long", timeZone: "UTC" });
    for (let weekday = 0; weekday < 7; weekday++) {
      let last = read(advice, 0, weekday, short);
      for (let age = 1; age < all; age++) {
        const next = read(advice, age, weekday + age, short);
        for (const part of parts) if (next[part] === last[part] || /[{}]|undefined/.test(next[part])) assert.fail(`${part} ${age}: ${next[part]}`);
        last = next;
      }
    }
  }
});

test("every language says the same things in its own letters", () => {
  assert.deepEqual(Object.keys(texts), order);
  /** The keys, the number of variants and the days they are kept for. */
  const shape = (value: unknown): unknown => (typeof value === "object" ? Object.entries(value!).map(([key, inner]) => [key, key === "when" ? inner : shape(inner)]) : typeof value);
  for (const language of order) {
    assert.deepEqual(shape(texts[language]), shape(texts.cis), language);
    assert.deepEqual(shape(words[language]), shape(words.cis), language);
    const everything = JSON.stringify([Object.values(words[language]), texts[language]]);
    assert.doesNotMatch(everything, / {2}|""|—/, language);
    if (language === "en") assert.doesNotMatch(everything, /[а-яіїєґ]/i);
    if (language === "uk") assert.doesNotMatch(everything, /[ыэъё]/i);
    if (language === "cis") assert.doesNotMatch(everything, /[іїєґ]/i);
  }
});
