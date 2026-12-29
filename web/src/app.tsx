import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import mark from "./art/mark.svg";
import { isLanguage, languages, order, pick, type Language } from "./language.ts";
import cis from "./runes/cis.json" with { type: "json" };
import { newYear } from "./runes/draw.ts";
import en from "./runes/en.json" with { type: "json" };
import type { Rune, Text } from "./runes/runes.ts";
import { gather } from "./runes/stones.ts";
import { Runes } from "./runes/table.tsx";
import { useToday } from "./runes/today.ts";
import uk from "./runes/uk.json" with { type: "json" };
import { Year } from "./runes/year.tsx";
import { load, save } from "./store.ts";
import { ready, tabOf } from "./tabs.ts";

const runeTexts: Record<Language, Record<Rune, Text>> = { en, uk, cis };

export function App() {
  const [hash, setHash] = useState(location.hash);
  const tab = tabOf(hash);
  const [language, setLanguage] = useState<Language>(() => load("language", pick(navigator.languages), isLanguage));
  const [day, look] = useToday();
  const season = newYear(day);
  const page = hash === "#/about" ? "about" : hash === "#/year" && season ? "year" : "runes";
  const { tag, words } = languages[language];

  useLayoutEffect(() => {
    document.documentElement.lang = tag;
    document.title = page === "about" ? words.aboutTitle : `SiviDivi · ${page === "year" ? words.table : words.title}`;
  }, [language, page]);
  useEffect(() => void gather(), []);
  useEffect(() => {
    const follow = () => setHash(location.hash);
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  // Another page starts at its heading.
  const shown = useRef(page);
  useLayoutEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    scrollTo(0, 0);
    document.querySelector<HTMLElement>("main h1")!.focus({ preventScroll: true });
  }, [page]);

  return (
    <>
      <div class="linen" />
      <header class="masthead">
        <a class="brand" href="#/">
          <img class="mark" src={mark} alt="" width="40" height="40" />
          SiviDivi
        </a>
        <label class="language">
          <svg class="icon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24ZM4 16h24M16 4c-7 7-7 17 0 24M16 4c7 7 7 17 0 24" />
          </svg>
          <select
            aria-label={words.language}
            value={language}
            onChange={(event) => {
              const chosen = event.currentTarget.value;
              if (!isLanguage(chosen)) return;
              setLanguage(chosen);
              save("language", chosen);
            }}
          >
            {order.map((id) => <option value={id} lang={languages[id].tag}>{languages[id].name}</option>)}
          </select>
        </label>
      </header>
      {page === "year"
        ? <Year key={season} year={season!} words={words} tag={tag} texts={runeTexts[language]} />
        : <Runes key={day} about={page === "about"} season={season !== undefined} texts={runeTexts[language]} {...{ day, look, words, tag }} />}
      {ready.length > 1 && (
        <nav aria-label={words.tabs}>
          {ready.map(({ id, word }) => <a href={`#/${id}`} aria-current={id === tab ? "page" : undefined}>{words[word]}</a>)}
        </nav>
      )}
    </>
  );
}
