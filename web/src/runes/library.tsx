import { useLayoutEffect, useRef } from "preact/hooks";
import type { Words } from "../language.ts";
import { play } from "../sound.ts";
import { Candle } from "./candle.tsx";
import { land } from "./cloth.tsx";
import { Origin } from "./origin.tsx";
import { ids, story, type Rune, type Side, type Text } from "./runes.ts";
import { Stone } from "./stone.tsx";
import { relight, usual, views, type Piece } from "./stones.ts";
import "./library.css";

type Book = { texts: Record<Rune, Text>; words: Words };
const address = (rune: Rune) => `#/runes/${rune}`;

// A little across, a little down, then the turn of each find. Leave the names level.
const places = [
  [-4, 6, -12], [-8, -9, 9], [1, -4, -6], [-3, 10, -16], [7, -4, 6], [1, 5, -17], [-3, -8, -5], [5, 8, 12],
  [5, -6, 11], [9, 12, -5], [3, -1, 6], [-5, -10, -9], [-5, 4, -6], [5, -7, 8], [0, 9, -11], [-7, -5, 9],
  [0, 8, -6], [-5, -7, 11], [5, 6, -9], [1, -5, 7], [6, -6, -13], [-3, 4, 5], [-6, 12, 10], [3, -5, -8],
] as const;

export function Library({ rune, reversed, day, texts, words }: Book & { day: string; rune?: Rune; reversed: boolean }) {
  if (rune) return <Entry key={rune} {...{ rune, reversed, texts, words }} />;
  return (
    <main class="library">
      <Candle day={day} />
      <div class="library-head">
        <a class="quiet return" href="#/"><span aria-hidden="true">←</span> <span>{words.title}</span></a>
        <h1 tabIndex={-1}>{words.library}</h1>
      </div>
      {[0, 8, 16].map((start) => (
        <ol class="family" role="list">
          {ids.slice(start, start + 8).map((id, i) => {
            const [across, down, turn] = places[start + i]!;
            return (
              <li>
                <a href={address(id)} style={{ left: `${across}%`, "--down": down / 100 }}>
                  <Stone piece={usual(id)} rune={id} turn={turn} small />
                  {texts[id].name}
                </a>
              </li>
            );
          })}
        </ol>
      ))}
      <a class="odin" href={address("blank")}>
        <Stone piece={usual("blank")} rune="blank" turn={13} />
        {texts.blank.name}
      </a>
    </main>
  );
}

/** The light of a find that turns. Until its pictures are here the find turns with the light it has. */
function Light({ piece, rune }: { piece: Piece; rune: Rune }) {
  const quarter = useRef<HTMLCanvasElement>(null), half = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    let gone = false;
    views(piece, rune).then((all) => gone || relight(piece, all, quarter.current!, half.current!)).catch(() => {});
    return () => {
      gone = true;
    };
  }, []);
  return <><canvas class="quarter" ref={quarter} width="1" height="1" /><canvas class="half" ref={half} width="1" height="1" /></>;
}

function Entry({ rune, reversed, texts, words }: Book & Side) {
  const text = texts[rune], piece = usual(rune);
  const { sign, legend, source } = story(text, reversed);
  const i = ids.indexOf(rune);
  const before = ids.at(i - 1)!, after = ids[(i + 1) % ids.length]!;
  useLayoutEffect(() => {
    const follow = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("header")) return;
      if (CSS.supports("selector(:popover-open)") && document.querySelector(":popover-open")) return;
      if (event.key === "ArrowLeft") location.hash = address(before);
      else if (event.key === "ArrowRight") location.hash = address(after);
      else if (event.key === "Escape" || (event.key === "ArrowUp" && !event.repeat && scrollY <= 0)) location.hash = "#/runes";
      else return;
      event.preventDefault();
    };
    addEventListener("keydown", follow);
    return () => removeEventListener("keydown", follow);
  }, [rune]);

  const way = (
    <nav class="neighbours" aria-label={words.library}>
      <a href={address(before)} aria-keyshortcuts="ArrowLeft" aria-label={`${words.previousRune}, ${texts[before].name}`}>
        <span aria-hidden="true">←</span>{texts[before].name}
      </a>
      <a class="quiet" href="#/runes" aria-keyshortcuts="Escape">{words.library}</a>
      <a href={address(after)} aria-keyshortcuts="ArrowRight" aria-label={`${words.nextRune}, ${texts[after].name}`}>
        {texts[after].name}<span aria-hidden="true">→</span>
      </a>
    </nav>
  );
  // Turn the whole find, grain and all. Its shadow stays on the cloth.
  const stone = (
    <span class="held">
      <Stone piece={piece} rune={rune} turn={places[i]?.[2] ?? 13}>{text.reversed && <Light piece={piece} rune={rune} />}</Stone>
    </span>
  );
  return (
    <main class="entry" tabIndex={-1} aria-labelledby="name" aria-describedby="meaning">
      <div class="study">
        {way}
        {text.reversed ? (
          <button
            class="turn" aria-pressed={reversed}
            onClick={() => {
              play("touch");
              if (document.getElementById("name")!.getBoundingClientRect().top < 0) scrollTo(0, 0);
              // The address knows of a touch that this page has not heard of yet.
              location.hash = address(rune) + (location.hash.endsWith("/reversed") ? "" : "/reversed");
            }}
            onTransitionEnd={(event) => {
              if (event.propertyName === "--spin") land({ piece, rune });
            }}
          >
            {stone}
            <span class="turn-label">
              <svg viewBox="0 0 36 24" aria-hidden="true">
                <path d="M3 19C5 2 26 0 32 16M23 13l9 4 1-10" />
              </svg>
              {words.turn}
            </span>
          </button>
        ) : stone}
      </div>
      <div class="legend">
        <div aria-live="polite" aria-atomic="true">
          <h1 id="name">{text.name}{reversed && <em> {words.reversed}</em>}</h1>
          <p class="sign" id="meaning">{sign}</p>
        </div>
        <article>
          {legend.split("\n\n").map((part) => <p key={part}>{part}</p>)}
          <Origin origin={text.origin} source={source} words={words} />
        </article>
      </div>
      {way}
    </main>
  );
}
