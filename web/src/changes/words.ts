import type { Language } from "../language.ts";
import originals from "./chinese.json" with { type: "json" };
import names from "./names.json" with { type: "json" };
import cis from "./words/cis.json" with { type: "json" };
import en from "./words/en.json" with { type: "json" };
import uk from "./words/uk.json" with { type: "json" };

export type Words = typeof en;
export const words: Record<Language, Words> = { en, uk, cis };
export { names, originals };

/** What we say about one place of the book. `book` is the translation, the rest is ours. */
export type Text = { title: string; you: string; book: string; then: string; parable: string[] };
/** The texts of a hexagram under the numbers of its lines, see `Passage`. */
export type Texts = Record<string, Text>;
/** A language comes whole, so the host can't tell from the requests what somebody reads. */
export const library: Record<Language, () => Promise<{ texts: Texts[] }>> = {
  en: () => import("./texts/en.ts"),
  uk: () => import("./texts/uk.ts"),
  cis: () => import("./texts/cis.ts"),
};
/** Puts `parts` into the empty places of a sentence. */
export const fill = (sentence: string, ...parts: string[]) => parts.reduce((text, part) => text.replace("{}", part), sentence);
export const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);
/** A dash never begins a line, and a word of one letter never ends one. */
export const tie = (text: string) => text.replaceAll(" —", "\u00a0—").replace(/(?<![\p{L}\d])(\p{L}) /gu, "$1\u00a0");
