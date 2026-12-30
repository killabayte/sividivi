import assert from "node:assert/strict";
import { test } from "node:test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import { canReverse, runes, type Rune, type Text } from "../src/runes/runes.ts";
import uk from "../src/runes/uk.json" with { type: "json" };
import { tabs } from "../src/tabs.ts";

const texts: Record<string, Record<Rune, Text>> = { en, uk, cis };
/** They retell an old story or borrow its beginning. The others are our own, and the site says so. */
const borrowed: string[] = ["ansuz", "raido", "perthro", "tiwaz", "ehwaz", "mannaz"];
const upright = { name: 14, sign: 36, legend: 1350, past: 180, now: 180, ahead: 180, origin: 155, source: 62 };
/** What a rune says when it lies upside down. It is always an old story told anew. */
const turned = { sign: 36, legend: 1350, past: 180, now: 180, ahead: 180, source: 70 };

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
      assert.equal(Boolean(reversed), canReverse(rune as Rune), `${language}: ${rune}`);
      if (reversed) {
        assert.deepEqual(Object.keys(reversed), Object.keys(turned), `${language}: ${rune}`);
        for (const [field, limit] of Object.entries(turned) as [keyof typeof turned, number][]) {
          const said: string = reversed[field];
          assert.ok(said.trim() && said.length <= limit && said !== words[field], `${language}: ${rune}, reversed ${field}`);
        }
      }
      // No rune tells a story that is short beside the others.
      assert.ok(words.legend.length >= 800, `${language}: ${rune}, ${words.legend.length} letters`);
      if (reversed) assert.ok(reversed.legend.length >= 800, `${language}: ${rune}, reversed, ${reversed.legend.length} letters`);
      assert.deepEqual(Object.keys(words), Object.keys(upright), `${language}: ${rune}`);
      for (const [field, limit] of Object.entries(upright) as [keyof typeof upright, number][]) {
        const where = `${language}: ${rune}.${field}`, said = words[field]!;
        assert.ok(said.length <= limit, where);
        assert.equal(Boolean(said.trim()), field !== "source" || borrowed.includes(rune), where);
      }
    }
  }
});
