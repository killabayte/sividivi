import assert from "node:assert/strict";
import { test } from "node:test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import { runes, type Rune, type Text } from "../src/runes/runes.ts";
import uk from "../src/runes/uk.json" with { type: "json" };
import { tabs } from "../src/tabs.ts";

const texts: Record<string, Record<Rune, Text>> = { en, uk, cis };
const longest = { name: 12, sign: 20, essence: 180, day: 110, question: 60 };
// We never predict. These patterns catch common phrases such as "you will" and "awaits you".
// The rest takes an editor.
const promise = {
  en: /\byou(?:['’]ll|\s+(?:will|shall))\b|\bawaits?\s+you\b|\byour\s+(?:fate|future|destiny)\b/i,
  uk: /(?<!\p{L})(?:ви|вас|вам|ваша?) (?:буде|чека|судил|дол)|станеться|\p{L}(?:ите|ете|єте)(?:ся|сь)?\s+незабаром/iu,
  cis: /(?<!\p{L})(?:вы|вас|вам|ваша?) (?:буде|жд[её]т|ожида|сужд|судьб)|случится/iu,
};

test("the 24 runes stand in the order of the Elder Futhark", () => {
  assert.equal(Object.values(runes).map(({ sign }) => sign).join(""), "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ");
  assert.equal(new Set(Object.values(runes).map(({ glyph }) => glyph)).size, 24);
});

test("every rune has complete texts of the right length in every language of the tab and avoids common predictions", () => {
  const languages = tabs.find(({ id }) => id === "runes")!.texts;
  assert.deepEqual(Object.keys(texts), languages);
  for (const language of languages) {
    const text = texts[language]!;
    assert.deepEqual(Object.keys(text), Object.keys(runes), language);
    for (const [rune, words] of Object.entries(text)) {
      assert.deepEqual(Object.keys(words).sort(), Object.keys(longest).sort(), `${language}: ${rune}`);
      for (const [field, limit] of Object.entries(longest) as [keyof Text, number][]) {
        const where = `${language}: ${rune}.${field}`;
        assert.ok(words[field].trim() && words[field].length <= limit, where);
        assert.doesNotMatch(words[field], promise[language], where);
      }
      assert.match(words.question, /\?$/, `${language}: ${rune}`);
    }
  }
});
