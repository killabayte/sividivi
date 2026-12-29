import cis from "./words/cis.json" with { type: "json" };
import en from "./words/en.json" with { type: "json" };
import uk from "./words/uk.json" with { type: "json" };

export type Words = typeof en;

/**
 * The languages of the interface in the order of the switch. `tag` is what browsers and screen readers understand.
 * The compiler refuses a language with a missing word, a test refuses an empty one.
 */
export const languages = {
  en: { name: "English", tag: "en", words: en },
  uk: { name: "Українська", tag: "uk", words: uk },
  cis: { name: "СНГ", tag: "ru", words: cis },
} satisfies Record<string, { name: string; tag: string; words: Words }>;

export type Language = keyof typeof languages;
export const order = Object.keys(languages) as Language[];
export const isLanguage = (value: unknown): value is Language => order.some((language) => language === value);

/** The first language of the reader that the site speaks, otherwise English. */
export function pick(wanted: readonly string[]): Language {
  for (const tag of wanted) {
    const found = order.find((language) => languages[language].tag === tag.toLowerCase().split("-")[0]);
    if (found) return found;
  }
  return "en";
}
