import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { About } from "./about.tsx";
import mark from "./art/mark.svg";
import { isLanguage, languages, order, pick, type Language } from "./language.ts";
import cis from "./runes/cis.json" with { type: "json" };
import en from "./runes/en.json" with { type: "json" };
import { isEve } from "./runes/eve.ts";
import { Library } from "./runes/library.tsx";
import { canReverse, isRune, type Rune, type Text } from "./runes/runes.ts";
import { Others, Runes } from "./runes/table.tsx";
import { useToday } from "./runes/today.ts";
import uk from "./runes/uk.json" with { type: "json" };
import { Sounds } from "./sounds.tsx";
import { load, save } from "./store.ts";

const runeTexts: Record<Language, Record<Rune, Text>> = { en, uk, cis };

function where(hash: string) {
  if (hash === "#/about") return { page: "about" } as const;
  const [, id, side] = /^#\/runes\/([^/]+)(\/reversed)?$/.exec(hash) ?? [];
  if (isRune(id)) return { page: id, reversed: !!side && canReverse(id) };
  if (hash === "#/runes" || hash.startsWith("#/runes/")) return { page: "library" } as const;
  return { page: "table" } as const;
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  const [language, setLanguage] = useState<Language>(() => load("language", pick(navigator.languages), isLanguage));
  const [day, look] = useToday();
  const { page, reversed = false } = where(hash);
  const texts = runeTexts[language];
  const { tag, words } = languages[language];

  useLayoutEffect(() => {
    document.documentElement.lang = tag;
    const title = isRune(page) ? texts[page].name + (reversed ? `, ${words.reversed}` : "") : page === "library" ? words.library : words.title;
    document.title = page === "about" ? words.aboutTitle : `SiviDivi · ${title}`;
  }, [language, page, reversed]);
  // Before the first paint: a key may be pressed at once.
  useLayoutEffect(() => {
    const follow = () => setHash(location.hash);
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  // Come back to the very stone we were reading, even far down a narrow cloth.
  const shown = useRef(page);
  useLayoutEffect(() => {
    const last = shown.current;
    if (last === page) return;
    shown.current = page;
    scrollTo(0, 0);
    const back = page === "library" && isRune(last) ? document.querySelector<HTMLElement>(`a[href="#/runes/${last}"]`) : null;
    if (back) back.focus();
    else document.querySelector<HTMLElement>("main[tabindex], main h1")!.focus({ preventScroll: true });
  }, [page]);

  return (
    <>
      <div class={isEve(day) ? "linen candlelight" : "linen"} />
      <header class="head">
        <a class="brand" href="#/"><img src={mark} alt="" width="35" height="35" />SiviDivi</a>
        <Others words={words} />
        <Sounds words={words} />
        <label class="language">
          <svg viewBox="0 0 32 32" aria-hidden="true">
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
      {page === "about" ? <About words={words} /> : page !== "table" && (
        <Library rune={page === "library" ? undefined : page} {...{ reversed, day, texts, words }} />
      )}
      <Runes key={day} away={page !== "table"} {...{ day, look, words, tag, texts }} />
    </>
  );
}
