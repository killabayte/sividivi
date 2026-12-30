import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { About } from "../about.tsx";
import type { Words } from "../language.ts";
import { load, save } from "../store.ts";
import { Candle } from "./candle.tsx";
import { Cloth, tilt, useArrival, type Drawn } from "./cloth.tsx";
import { cast, today } from "./draw.ts";
import { day as draw } from "./picture.ts";
import { canReverse, isRune, spreads, story, type Count, type Place, type Rune, type Side, type Text } from "./runes.ts";
import { address, Share, usePicture } from "./share.tsx";
import { Origin } from "./origin.tsx";
import { Still } from "./still.tsx";
import { Stone } from "./stone.tsx";
import { isPiece, usual } from "./stones.ts";

type Kept = { day: string; drawn: Drawn[] };
const counts = [1, 2, 3] as const;
const isCount = (value: unknown): value is Count => counts.some((count) => count === value);
/** One rune is kept as it was kept before there were several. */
const keys = { 1: "runes.day", 2: "runes.two", 3: "runes.three" } as const;
type Loose = { rune: Rune; reversed?: unknown; piece?: unknown };
const isLoose = (value: unknown): value is Loose => isRune((value as Partial<Loose> | null)?.rune);
const isKept = (value: unknown): value is { day: string; drawn?: unknown } => typeof (value as Partial<Kept> | null)?.day === "string";
/** The last runes of a spread, also when their day is over: only the next draw writes over them, so an open tab does not erase those of another. */
const last = (count: Count): Kept | null => {
  const kept = load(keys[count], null, isKept);
  const drawn = count === 1 ? [kept] : kept?.drawn;
  if (!kept || !Array.isArray(drawn) || drawn.length !== count || !drawn.every(isLoose) || new Set(drawn.map(({ rune }) => rune)).size !== count) return null;
  return {
    day: kept.day,
    drawn: drawn.map(({ rune, reversed, piece }) => ({ rune, reversed: reversed === true && canReverse(rune), piece: isPiece(piece) ? piece : usual(rune) })),
  };
};

const recall = () => ({ 1: last(1), 2: last(2), 3: last(3) });

/** 31 December 2026, in the words of the reader and without the short "year" that some languages add. */
const written = (day: string, tag: string) =>
  new Intl.DateTimeFormat(tag === "en" ? "en-GB" : tag, { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00`)).replace(/\s\p{L}\.$/u, "");

type Saying = { day: string; words: Words; tag: string; texts: Record<Rune, Text> };

/** The runes of one day. At midnight the whole table is set anew, whatever was going on: `key` is the day. */
export function Runes({ day, look, about, words, tag, texts }: Saying & { look: () => void; about: boolean }) {
  // Each spread keeps its last runes until midnight.
  const [count, setCount] = useState(() => load("runes.spread", 1, isCount));
  const [kept, setKept] = useState(recall);
  // What the stones on the cloth hold, while they lie there, and which of them were touched.
  const [bag, setBag] = useState<Side[]>();
  const [touched, setTouched] = useState<number[]>([]);
  // Where the stone lay when it was turned, so that the reading can take it over from there. Null without motion.
  const [from, setFrom] = useState<DOMRect | null>();
  // Somebody went back to the pouch. The reading is still there until the last of the new runes has been touched.
  const [anew, setAnew] = useState(false);
  const mine = !anew && kept[count]?.day === day ? kept[count].drawn : undefined;

  useEffect(() => {
    const follow = () => setKept(recall());
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, []);

  // A stone that was turning when About came has turned, and it does not fly in afterwards.
  useLayoutEffect(() => {
    if (!about) return;
    setFrom(undefined);
    if (touched.length === count) setBag(undefined);
  }, [about]);

  // The switch stands elsewhere on a table with a reading, so the keyboard follows it there.
  const changed = useRef(false);
  useLayoutEffect(() => {
    if (changed.current) document.querySelector<HTMLElement>(".spreads :checked")?.focus({ preventScroll: true });
    changed.current = false;
  }, [count]);
  // The way back to the pouch starts at the top, like every page.
  const returning = useRef(false);
  useLayoutEffect(() => {
    if (returning.current) {
      scrollTo(0, 0);
      document.querySelector<HTMLElement>("main h1")!.focus({ preventScroll: true });
    }
    returning.current = false;
  }, [anew]);
  const again = () => {
    returning.current = true;
    setAnew(true);
    setFrom(undefined);
  };
  const spill = () => {
    setTouched([]);
    setBag(cast());
  };
  const change = (next: Count) => {
    changed.current = true;
    save("runes.spread", next);
    setCount(next);
    setAnew(false);
    setFrom(undefined);
  };
  /** Says whether the touched stone may turn. The last one completes the spread. */
  const touch = (next: number[], drawn: Drawn[]): boolean => {
    if (today() !== day) {
      look();
      return false;
    }
    setTouched(next);
    if (drawn.length === count) {
      save(keys[count], count === 1 ? { day, ...drawn[0] } : { day, drawn });
      setKept({ ...kept, [count]: { day, drawn } });
      setAnew(false);
    }
    return true;
  };

  if (about) return <About words={words} />;
  const places = spreads[count];
  if (bag)
    return (
      <Cloth
        bag={bag}
        touched={touched}
        title={words.touch}
        places={places.map((place) => words[place])}
        label={words.runeLabel}
        name={(side) => title(side, texts, words)}
        onTouch={touch}
        onTurned={(place) => {
          setFrom(place);
          setBag(undefined);
        }}
      />
    );
  const spread = <Spread count={count} words={words} onChange={change} />;
  if (mine)
    return (
      <>
        {spread}
        {count === 1
          ? <Reading drawn={mine[0]!} text={texts[mine[0]!.rune]} {...{ from, day, words, tag, again }} />
          : <Several key={count} drawn={mine} places={places} {...{ from, words, texts, again }} />}
      </>
    );
  return (
    <main class="table">
      <Still day={day} />
      <section class="welcome">
        <h1 tabIndex={-1}>{words.title}</h1>
        <p>{words[openings[count]]}</p>
        <div class="choices">
          {spread}
          <button class="primary" onClick={spill}>{words.cast}</button>
          <a class="quiet" href="#/about">{words.about}</a>
        </div>
      </section>
    </main>
  );
}
const amounts = { 1: "one", 2: "two", 3: "three" } as const;
const openings = { 1: "opening", 2: "openingTwo", 3: "openingThree" } as const;
/** How many runes the person draws. */
const Spread = ({ count, words, onChange }: { count: Count; words: Words; onChange: (count: Count) => void }) => (
  <fieldset class="spreads" aria-label={words.spread}>
    {counts.map((one) => (
      <label><input type="radio" name="spread" checked={one === count} onChange={() => onChange(one)} /><span>{words[amounts[one]]}</span></label>
    ))}
  </fieldset>
);
/** The name of a rune as it lies. */
const title = ({ rune, reversed }: Side, texts: Record<Rune, Text>, words: Words) => (reversed ? `${texts[rune].name}, ${words.reversed}` : texts[rune].name);

/** The story of a rune and what it says about the time it was drawn for. */
function Tale({ rune, reversed, text, place, words }: Side & { text: Text; place: Place; words: Words }) {
  const { legend, source, [place]: closing } = story(text, reversed);
  return (
    <article>
      {legend.split("\n\n").map((part) => <p key={part}>{part}</p>)}
      <p class="closing">{closing}</p>
      <Origin key={rune} origin={text.origin} source={source} words={words} />
    </article>
  );
}

function Reading({ drawn: { rune, reversed, piece }, text, day, words, tag, from, again }: {
  drawn: Drawn; text: Text; day: string; words: Words; tag: string; from?: DOMRect | null; again: () => void;
}) {
  const { heading, specimen, fresh } = useArrival(from, { piece, rune });
  const { sign, legend, now } = story(text, reversed);
  const kind = reversed ? `${words.day}, ${words.reversed}` : words.day;
  // Nothing moves any more when the picture is drawn, so it cannot hold up a motion.
  const picture = usePicture(`SiviDivi-${day}.jpg`, fresh ? undefined : `${day} ${rune} ${reversed} ${piece} ${tag}`, () =>
    draw({
      kind, name: text.name, sign, legend, closing: now,
      rune, reversed, piece, date: written(day, tag), address,
    }));
  return (
    <main class={fresh ? "reading fresh" : "reading"}>
      <div class="reading-head">
        <p class="kind" id="kind">{kind}</p>
        <div class="specimen" ref={specimen}><Stone {...{ piece, rune, reversed }} turn={tilt} /></div>
        <h1 ref={heading} tabIndex={-1} aria-describedby="kind">{text.name}</h1>
        <p class="sign">{sign}</p>
        <Candle day={day} />
      </div>
      <Tale {...{ rune, reversed, text, words }} place="now" />
      <div class="actions">
        <Share picture={picture} words={words} />
        <button class="again" onClick={again}>{words.again}</button>
        <a class="quiet" href="#/about">{words.about}</a>
      </div>
    </main>
  );
}

/** Two or three runes: all stones side by side, then what each of them says in its place. */
function Several({ drawn, places, words, texts, from, again }: {
  drawn: Drawn[]; places: readonly Place[]; words: Words; texts: Record<Rune, Text>; from?: DOMRect | null; again: () => void;
}) {
  const { heading, specimen, fresh } = useArrival(from, drawn[0]!);
  return (
    <main class={fresh ? "reading several fresh" : "reading several"}>
      <h1 class="unseen" ref={heading} tabIndex={-1}>{words[amounts[drawn.length as Count]]}</h1>
      <div class="row" ref={specimen} aria-hidden="true">
        {drawn.map((one, i) => (
          <div>
            <p class="kind">{words[places[i]!]}</p>
            <div class="specimen"><Stone {...one} turn={tilt} /></div>
            <p class="name">{texts[one.rune].name}</p>
          </div>
        ))}
      </div>
      {drawn.map((one, i) => {
        const text = texts[one.rune];
        return (
          <section>
            <p class="kind">{words[places[i]!]}</p>
            <h2>{title(one, texts, words)}</h2>
            <p class="sign">{story(text, one.reversed).sign}</p>
            <Tale {...one} {...{ text, words }} place={places[i]!} />
          </section>
        );
      })}
      <div class="actions">
        <button class="again" onClick={again}>{words.again}</button>
        <a class="quiet" href="#/about">{words.about}</a>
      </div>
    </main>
  );
}
