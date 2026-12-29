type Motif = "hold" | "road" | "weather" | "growth" | "light";
type Sign = { sign: string; motif: Motif; glyph: string; uncertain?: true };

/**
 * The 24 runes of the Elder Futhark in their old order. `sign` is the character of Unicode, `glyph` our own strokes on a
 * slip of 110 by 160, `uncertain` marks a name or a meaning that scholars dispute. The words are in the files beside.
 * They draw chiefly on the Old English, Norwegian and Icelandic rune poems in the edition of Bruce Dickins (1915), Gebo also
 * on Hávamál 145, Tiwaz on the story of Týr and the wolf in the Edda. The daily texts and the questions are our own.
 */
export const runes = {
  fehu: { sign: "ᚠ", motif: "hold", glyph: "M38 129V31M38 89L80 57M38 61L78 31" },
  uruz: { sign: "ᚢ", motif: "growth", glyph: "M32 128V32L78 61V128" },
  thurisaz: { sign: "ᚦ", motif: "weather", glyph: "M36 129V30M36 51L79 80L36 109" },
  ansuz: { sign: "ᚨ", motif: "light", glyph: "M36 129V32L79 62M36 63L79 93" },
  raido: { sign: "ᚱ", motif: "road", glyph: "M34 129V32L79 61L34 88M36 87L80 129" },
  kenaz: { sign: "ᚲ", motif: "light", glyph: "M77 34L31 80L77 126", uncertain: true },
  gebo: { sign: "ᚷ", motif: "hold", glyph: "M25 35L85 125M85 35L25 125" },
  wunjo: { sign: "ᚹ", motif: "hold", glyph: "M35 129V32L78 62L35 91" },
  hagalaz: { sign: "ᚺ", motif: "weather", glyph: "M30 31V129M80 31V129M30 60L80 99" },
  naudiz: { sign: "ᚾ", motif: "weather", glyph: "M55 30V130M22 61L88 99" },
  isa: { sign: "ᛁ", motif: "weather", glyph: "M55 30V130" },
  jera: { sign: "ᛃ", motif: "growth", glyph: "M60 31L24 62L60 93M50 67L86 98L50 129" },
  eihwaz: { sign: "ᛇ", motif: "growth", glyph: "M27 109L55 128V32L83 51" },
  perthro: { sign: "ᛈ", motif: "hold", glyph: "M80 33L57 56L30 33V127L57 104L80 127", uncertain: true },
  algiz: { sign: "ᛉ", motif: "weather", glyph: "M55 31V129M23 44L55 80L87 44", uncertain: true },
  sowilo: { sign: "ᛊ", motif: "light", glyph: "M80 31L32 57L72 80L32 103L80 129" },
  tiwaz: { sign: "ᛏ", motif: "road", glyph: "M55 129V32M23 65L55 32L87 65" },
  berkana: { sign: "ᛒ", motif: "growth", glyph: "M34 32L76 56L34 80L76 104L34 128Z" },
  ehwaz: { sign: "ᛖ", motif: "road", glyph: "M27 129V33L55 65L83 33V129" },
  mannaz: { sign: "ᛗ", motif: "hold", glyph: "M28 129V32L82 88M82 129V32L28 88" },
  laguz: { sign: "ᛚ", motif: "road", glyph: "M35 129V32L79 73" },
  ingwaz: { sign: "ᛜ", motif: "growth", glyph: "M55 40L87 80L55 120L23 80Z" },
  dagaz: { sign: "ᛞ", motif: "light", glyph: "M23 38V122L87 38V122Z" },
  othala: { sign: "ᛟ", motif: "hold", glyph: "M22 129L83 68L55 35L27 68L88 129" },
} satisfies Record<string, Sign>;

export type Rune = keyof typeof runes;
export const ids = Object.keys(runes) as Rune[];
/** What a rune says in one language. */
export type Text = Record<"name" | "sign" | "essence" | "day" | "question", string>;
