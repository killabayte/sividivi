import assert from "node:assert/strict";
import { test } from "node:test";
import { isLanguage, languages, order, pick } from "../src/language.ts";
import { load, save } from "../src/store.ts";
import { tabOf } from "../src/tabs.ts";

test("no word is empty in any language", () => {
  for (const [language, { words }] of Object.entries(languages))
    for (const [key, word] of Object.entries(words)) assert.ok(word.trim(), `${language}: ${key}`);
});

test("the language follows the reader, English is the first and the last resort", () => {
  assert.deepEqual(order, ["en", "uk", "cis"]);
  assert.equal(pick(["uk-UA", "en"]), "uk");
  assert.equal(pick(["ja", "RU-ru", "uk"]), "cis");
  assert.equal(pick(["de", "pl"]), "en");
  assert.equal(pick([]), "en");
  assert.equal(isLanguage("cis"), true);
  assert.equal(isLanguage("toString"), false);
});

test("an unknown address and a tab that is not ready open the runes", () => {
  for (const hash of ["", "#", "#/runes", "#/changes", "#/nonsense/1"]) assert.equal(tabOf(hash), "runes");
});

test("the store survives damaged values and a browser that refuses storage", () => {
  const isText = (value: unknown): value is string => typeof value === "string";
  const kept = new Map<string, string>();
  const storage = { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) };
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => storage });
  assert.equal(load("theme", "linen", isText), "linen");
  save("theme", "frost");
  assert.deepEqual([...kept.keys()], ["sividivi:1:theme"]);
  save("theme", undefined);
  assert.equal(load("theme", "linen", isText), "frost");
  assert.equal(load("missing", "linen", (value): value is string | null => value === null || isText(value)), "linen");
  kept.set("sividivi:1:theme", "{");
  assert.equal(load("theme", "linen", isText), "linen");
  kept.set("sividivi:1:theme", "7");
  assert.equal(load("theme", "linen", isText), "linen");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => { throw new Error("refused"); } });
  assert.equal(load("theme", "linen", isText), "linen");
  save("theme", "grove");
  assert.equal(load("theme", "linen", isText), "grove");
  // It keeps again, and the newer value wins.
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => storage });
  assert.equal(load("theme", "linen", isText), "grove");
  save("theme", "hearth");
  assert.deepEqual([load("theme", "linen", isText), kept.get("sividivi:1:theme")], ["hearth", '"hearth"']);
});
