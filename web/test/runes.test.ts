import assert from "node:assert/strict";
import { test } from "node:test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import { canReverse, runes, type Rune, type Text } from "../src/runes/runes.ts";
import uk from "../src/runes/uk.json" with { type: "json" };
import { tabs } from "../src/tabs.ts";

const texts: Record<string, Record<Rune, Text>> = { en, uk, cis };
/** They retell an old story or borrow its beginning. The others are our own, and the site says so. */
const borrowed: string[] = ["ansuz", "raido", "perthro", "sowilo", "tiwaz", "ehwaz", "mannaz"];
const longest = { name: 14, sign: 36, legend: 530, past: 125, now: 125, ahead: 125, origin: 155, source: 62 };

test("the 24 runes stand in the order of the Elder Futhark, the blank one is the last", () => {
  assert.equal(Object.values(runes).join(""), "ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ");
  assert.equal(Object.keys(runes).length, 25);
  assert.equal(Object.keys(runes).at(-1), "blank");
});

test("every rune has complete texts of a readable length in every language of the tab", () => {
  const languages = tabs.find(({ id }) => id === "runes")!.texts;
  assert.deepEqual(Object.keys(texts), languages);
  for (const language of languages) {
    const text = texts[language]!;
    assert.deepEqual(Object.keys(text), Object.keys(runes), language);
    for (const [rune, { reversed, ...words }] of Object.entries(text)) {
      // Exactly those runes that look different upside down have closings for that side, and they are other ones.
      assert.equal(Boolean(reversed), canReverse(rune as Rune), `${language}: ${rune}`);
      if (reversed) {
        assert.deepEqual(Object.keys(reversed), ["past", "now", "ahead"], `${language}: ${rune}`);
        for (const [time, closing] of Object.entries(reversed)) {
          assert.ok(closing.trim() && closing.length <= longest.now, `${language}: ${rune}, reversed ${time}`);
          assert.notEqual(closing, words[time as "now"]);
        }
      }
      assert.deepEqual(Object.keys(words), Object.keys(longest), `${language}: ${rune}`);
      for (const [field, limit] of Object.entries(longest) as [keyof typeof longest, number][]) {
        const where = `${language}: ${rune}.${field}`;
        assert.ok(words[field].length <= limit, where);
        if (field === "source") assert.equal(Boolean(words.source.trim()), borrowed.includes(rune), where);
        else assert.ok(words[field].trim(), where);
      }
    }
  }
});
