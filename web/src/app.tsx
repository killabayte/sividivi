import { useEffect, useState } from "preact/hooks";
import { languages, pick } from "./language.ts";
import { Masters, Slip } from "./slip.tsx";
import { ready, tabOf } from "./tabs.ts";

const language = pick(navigator.languages);
const words = languages[language];

/** The slips in front of the pouch: Algiz, Raido and Gebo. */
const opening = [
  { glyph: "M55 31V129M23 44L55 80L87 44", cut: 0, turn: 11 },
  { glyph: "M34 129V32L79 61L34 88M36 87L80 129", cut: 1, turn: -16 },
  { glyph: "M25 35L85 125M85 35L25 125", cut: 2, turn: 18 },
];

export function App() {
  const [tab, setTab] = useState(() => tabOf(location.hash));
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = `SiviDivi · ${words.title}`;
    const follow = () => setTab(tabOf(location.hash));
    addEventListener("hashchange", follow);
    return () => removeEventListener("hashchange", follow);
  }, []);

  return (
    <>
      <Masters />
      <div class="linen" />
      <header class="masthead">
        <a class="brand" href="#/">
          <svg class="icon" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M12.5 9.5 20 2l9 9-12 12M30.5 12.5 38 20l-9 9-12-12M27.5 30.5 20 38l-9-9 12-12M9.5 27.5 2 20l9-9 12 12M10.8 15v9m18.4-8v9M15 29.2h9M16 10.8h9" />
          </svg>
          SiviDivi
        </a>
      </header>
      <main class="table">
        <div class="still" aria-hidden="true">
          <div class="arrangement">
            <div class="pouch" />
            {opening.map((slip) => <div class="hero-piece"><Slip {...slip} /></div>)}
          </div>
          <div class="oats" />
        </div>
        <section class="welcome">
          <h1>{words.title}</h1>
          <p>{words.opening}</p>
        </section>
      </main>
      {ready.length > 1 && (
        <nav aria-label={words.tabs}>
          {ready.map(({ id, word }) => <a href={`#/${id}`} aria-current={id === tab ? "page" : undefined}>{words[word]}</a>)}
        </nav>
      )}
    </>
  );
}
