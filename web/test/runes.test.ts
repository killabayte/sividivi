import assert from "node:assert/strict";
import { test } from "node:test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import { runes, type Rune, type Text } from "../src/runes/runes.ts";
import uk from "../src/runes/uk.json" with { type: "json" };
import { tabs } from "../src/tabs.ts";

const texts: Record<string, Record<Rune, Text>> = { en, uk, cis };
const longest = { name: 14, sign: 36, legend: 530, past: 125, now: 125, ahead: 125, origin: 155, source: 62 };

test("the 24 runes stand in the order of the Elder Futhark, the blank one is the last", () => {
  assert.equal(Object.values(runes).map(({ sign }) => sign).join(""), "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ");
  assert.equal(new Set(Object.values(runes).map(({ glyph }) => glyph)).size, 25);
  assert.equal(Object.keys(runes).at(-1), "blank");
});

test("every rune has complete texts of a readable length in every language of the tab", () => {
  const languages = tabs.find(({ id }) => id === "runes")!.texts;
  assert.deepEqual(Object.keys(texts), languages);
  for (const language of languages) {
    const text = texts[language]!;
    assert.deepEqual(Object.keys(text), Object.keys(runes), language);
    for (const [rune, words] of Object.entries(text)) {
      assert.deepEqual(Object.keys(words), Object.keys(longest), `${language}: ${rune}`);
      for (const [field, limit] of Object.entries(longest) as [keyof Text, number][]) {
        const where = `${language}: ${rune}.${field}`;
        assert.ok(words[field].length <= limit, where);
        // Whose legend it is, every language says alike.
        if (field === "source") assert.equal(!words.source, !cis[rune as Rune].source, where);
        else assert.ok(words[field].trim(), where);
      }
    }
  }
});
