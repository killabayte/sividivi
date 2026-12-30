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
 * Only these fall upside down. Eight others look the same then, and the blank one has no top. Sowilo, with its four
 * strokes, would only be mirrored: it was cut both ways round, so it is read one way.
 */
const twoWays: readonly Rune[] = [
  "fehu", "uruz", "thurisaz", "ansuz", "raido", "kenaz", "wunjo", "perthro", "algiz", "tiwaz", "berkana", "ehwaz", "mannaz", "laguz", "othala",
];
export const canReverse = (rune: Rune) => twoWays.includes(rune);
/** A rune as it lies on the cloth. */
export type Side = { rune: Rune; reversed: boolean };

/**
 * What a rune stands for, its story and what the story says about now. An empty line parts the paragraphs. `source` is the
 * old tale behind the story, empty when it is our own.
 */
type Story = Record<"sign" | "legend" | "now" | "source", string>;
/**
 * What a rune says in one language: its story, then where its name comes from. A rune that can lie upside down stands for
 * something else then and has a story of its own. `past` and `ahead` close a short legend when the rune stands for another
 * time; the carved runes that always fall upright have none yet.
 */
export type Text = Story & Record<"name" | "origin", string> & { past?: string; ahead?: string; reversed?: Story };
export const story = (text: Text, reversed: boolean): Story => (reversed && text.reversed) || text;
