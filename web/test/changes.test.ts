import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import chinese from "../src/changes/chinese.json" with { type: "json" };
import names from "../src/changes/names.json" with { type: "json" };
import { order } from "../src/language.ts";
import { inChinese, translated } from "./formulas.ts";

test("the Chinese book has 64 Judgments, six lines after each of them and two extra texts", () => {
  assert.deepEqual(chinese.map((places) => places.length), Array.from({ length: 64 }, (_, i) => (i < 2 ? 8 : 7)));
  assert.equal(new Set(chinese.map(([judgment]) => judgment)).size, 64);
  for (const place of chinese.flat()) assert.match(place, /^[\p{Script=Han}，；：？]*(?:[。？][\p{Script=Han}，；：？]*)*[。？]$/u);
});

test("every hexagram and every trigram has a name of its own in each language", () => {
  assert.deepEqual(Object.keys(names).sort(), [...order].sort());
  for (const language of order) {
    const { hexagrams, trigrams } = names[language];
    assert.equal(new Set(hexagrams).size, 64);
    assert.deepEqual(Object.keys(trigrams), ["乾", "坤", "震", "巽", "坎", "離", "艮", "兌"]);
    assert.equal(new Set(Object.values(trigrams)).size, 8);
  }
});

/** The texts come in parts, see #21 to #25. */
const written = 50;
type Text = { title: string; you: string; book: string; then: string; parable: string[] };
const texts = Object.fromEntries(order.map((language) => {
  const folder = new URL(`../src/changes/texts/${language}/`, import.meta.url);
  return [language, readdirSync(folder).sort().map((file, i): Record<string, Text> => {
    assert.equal(file, `${String(i + 1).padStart(2, "0")}.json`);
    return JSON.parse(readFileSync(new URL(file, folder), "utf8"));
  })];
}));
/** Every text with its Chinese original; `at` is its place in the book: 5.0 is a Judgment, 5.1 a first line. */
const all = (language: string) => texts[language]!.flatMap((hexagram, i) => Object.entries(hexagram).map(([place, text]) => ({ at: `${i + 1}.${place}`, text, original: chinese[i]![Number(place)]! })));

/** In 23.1 and 23.2 steadfastness is destroyed, in the other places it brings the misfortune, the danger or the shame itself: there the two signs are compared one by one. */
const cause = ["23.1", "23.2", "32.1", "32.3", "34.3", "35.4"];
const expected = (at: string, original: string) => inChinese(original).flatMap((formula) => (cause.includes(at) && /^貞[凶厲吝]$/u.test(formula) ? [...formula] : [formula]));

for (const language of order) {
  test(`${language}: every place of a hexagram has its texts, each short enough for the page, and a panda in its parable`, () => {
    assert.equal(texts[language]!.length, written);
    texts[language]!.forEach((hexagram, i) => assert.deepEqual(Object.keys(hexagram), chinese[i]!.map((_, place) => String(place))));
    for (const { at, text } of all(language)) {
      assert.deepEqual(Object.keys(text), ["title", "you", "book", "then", "parable"], at);
      const { title, you, book, then, parable } = text;
      for (const part of [title, you, book, then, ...parable]) assert.match(part, /^\S(?:.*\S)?$/, at);
      assert.ok(title.length <= 60 && you.length <= 170 && then.length <= 250, at);
      // Two sentences.
      assert.match(you, /^(?:[^.!?…]*\p{L}[^.!?…]*[.!?…]+[»’”]?(?:\s+|$)){2}$/u, at);
      const length = parable.join("").length;
      assert.ok(length >= 500 && length <= 900, `${at}: ${length}`);
      assert.match(parable.join(" "), /panda|панд/i, at);
    }
    // No parable, no title and no advice comes twice.
    for (const part of ["title", "you", "parable"] as const) assert.equal(new Set(all(language).map(({ text }) => String(text[part]))).size, all(language).length);
  });

  test(`${language}: the formulas of the Chinese book stand in the translation, each said in its one way and in the same order`, () => {
    for (const { at, text, original } of all(language)) assert.deepEqual(translated(text.book, language), expected(at, original), `${at}: ${original} ${text.book}`);
  });
}

test("a formula is not taken for its opposite, for a stronger one or for a part of another word", () => {
  for (const [language, text, found] of [
    ["en", "Great good fortune. Supreme good fortune. Good fortune. Misfortune.", ["大吉", "元吉", "吉", "凶"]],
    ["uk", "Велике щастя. Найвище щастя. Щастя. Біда.", ["大吉", "元吉", "吉", "凶"]],
    ["cis", "Большое счастье. Великое счастье. Счастье. Беда.", ["大吉", "元吉", "吉", "凶"]],
    ["en", "You are to blame. Distrust. It is not good to set out. Do not set out. Set out.", ["不利有攸往", "勿用有攸往", "有攸往"]],
    ["uk", "Є провина. Нещастя. Враження. Не варто переправлятися через велику річку.", ["不利涉大川"]],
    ["cis", "Есть вина. Несчастье. Неуспех. Не стоит переправляться через большую реку.", ["不利涉大川"]],
    ["en", "No good fortune. Trustee. Trustless.", []],
    ["uk", "Щастя немає. Буде каяття.", []],
    ["cis", "Счастья нет.", []],
    ["en", "Stay steadfast. Dangerous. Even with steadfastness, misfortune. Steadfastness brings misfortune.", ["貞厲", "貞凶", "貞", "凶"]],
    ["uk", "Зберігай стійкість. Небезпечно. Навіть за стійкості біда. Стійкість приносить біду.", ["貞厲", "貞凶", "貞", "凶"]],
    ["cis", "Храни стойкость. Опасно. Даже при стойкости беда. Стойкость приносит беду.", ["貞厲", "貞凶", "貞", "凶"]],
  ] as const) assert.deepEqual(translated(text, language), found);
});
