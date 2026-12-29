/**
 * The 24 runes of the Elder Futhark in their old order, and the blank one, popularised by a book of 1982. Beside each is
 * its character of Unicode. The words are in the files beside, the carvings in `art/stones`.
 */
export const runes = {
  fehu: "ᚠ",
  uruz: "ᚢ",
  thurisaz: "ᚦ",
  ansuz: "ᚨ",
  raido: "ᚱ",
  kenaz: "ᚲ",
  gebo: "ᚷ",
  wunjo: "ᚹ",
  hagalaz: "ᚺ",
  naudiz: "ᚾ",
  isa: "ᛁ",
  jera: "ᛃ",
  eihwaz: "ᛇ",
  perthro: "ᛈ",
  algiz: "ᛉ",
  sowilo: "ᛊ",
  tiwaz: "ᛏ",
  berkana: "ᛒ",
  ehwaz: "ᛖ",
  mannaz: "ᛗ",
  laguz: "ᛚ",
  ingwaz: "ᛜ",
  dagaz: "ᛞ",
  othala: "ᛟ",
  blank: "",
} satisfies Record<string, string>;

export type Rune = keyof typeof runes;
export const ids = Object.keys(runes) as Rune[];
export const isRune = (value: unknown): value is Rune => typeof value === "string" && Object.hasOwn(runes, value);
/**
 * What a rune says in one language: its legend and three closings, one for each time the rune can stand for, then where
 * its name comes from. `source` is the saga which the legend retells, empty when the legend is our own.
 */
export type Text = Record<"name" | "sign" | "legend" | "past" | "now" | "ahead" | "origin" | "source", string>;
