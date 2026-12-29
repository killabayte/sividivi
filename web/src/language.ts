import ru from "./words/ru.json" with { type: "json" };

export type Words = typeof ru;

/** The languages of the interface. The compiler refuses one with a missing word, a test refuses an empty one. */
export const languages = { ru } satisfies Record<string, Words>;
export type Language = keyof typeof languages;

/** The first language of the reader that the site speaks, otherwise the first one of the site. */
export function pick(wanted: readonly string[]): Language {
  const known = Object.keys(languages) as [Language, ...Language[]];
  for (const tag of wanted) {
    const found = known.find((language) => language === tag.toLowerCase().split("-")[0]);
    if (found) return found;
  }
  return known[0];
}
