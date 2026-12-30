import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import { About } from "../about.tsx";
import type { Words } from "../language.ts";
import { load, save } from "../store.ts";
import { Candle } from "./candle.tsx";
import { Cloth, tilt, useArrival, type Drawn } from "./cloth.tsx";
import { cast, today } from "./draw.ts";
import { day as draw } from "./picture.ts";
import { canReverse, isRune, story, type Rune, type Side, type Text } from "./runes.ts";
import { address, Share, usePicture } from "./share.tsx";
import { Origin } from "./origin.tsx";
import { Still } from "./still.tsx";
import { Stone } from "./stone.tsx";
import { isPiece, usual } from "./stones.ts";

type Kept = Drawn & { day: string };
const isKept = (value: unknown): value is { day: string; rune: Rune; reversed?: unknown; piece?: unknown } => {
  const { day, rune } = (value ?? {}) as Partial<Kept>;
  return typeof day === "string" && isRune(rune);
};
/** The last rune, also when its day is over: only the next draw writes over it, so no tab can erase the rune of another. */
const recall = (): Kept | null => {
  const kept = load("runes.day", null, isKept);
  if (!kept) return null;
  const { day, rune, reversed, piece } = kept;
  return { day, rune, reversed: reversed === true && canReverse(rune), piece: isPiece(piece) ? piece : usual(rune) };
};

/** 31 December 2026, in the words of the reader and without the short "year" that some languages add. */
const written = (day: string, tag: string) =>
  new Intl.DateTimeFormat(tag === "en" ? "en-GB" : tag, { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00`)).replace(/\s\p{L}\.$/u, "");

type Saying = { day: string; words: Words; tag: string; texts: Record<Rune, Text> };

/** The rune of one day. At midnight the whole table is set anew, whatever was going on: `key` is the day. */
export function Runes({ day, look, about, words, tag, texts }: Saying & { look: () => void; about: boolean }) {
  const [kept, setKept] = useState(recall);
  // What the stones on the cloth hold, while they lie there.
  const [bag, setBag] = useState<Side[]>();
  // Where the stone lay when it was turned, so that the reading can take it over from there. Null without motion.
  const [from, setFrom] = useState<DOMRect | null>();
  const mine = kept?.day === day ? kept : undefined;

  useEffect(() => {
    const follow = () => setKept(recall());
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, []);

  // A stone that was turning when About came has turned, and it does not fly in afterwards.
  useLayoutEffect(() => {
    if (!about) return;
    setFrom(undefined);
    if (mine) setBag(undefined);
  }, [about, mine]);

  /** Says whether the touched stone may turn. */
  const touch = (stone: Drawn): boolean => {
    if (today() !== day) {
      look();
      return false;
    }
    // Another tab may have drawn since. The oracle answers once.
    const before = recall();
    if (before?.day === day) {
      setKept(before);
      setFrom(null);
      setBag(undefined);
      return false;
    }
    const drawn = { day, ...stone };
    save("runes.day", drawn);
    setKept(drawn);
    return true;
  };

  if (about) return <About words={words} />;
  if (bag)
    return (
      <Cloth
        bag={bag}
        title={words.touch}
        label={words.runeLabel}
        onTouch={touch}
        onTurned={(place) => {
          setFrom(place);
          setBag(undefined);
        }}
      />
    );
  if (mine) return <Reading drawn={mine} text={texts[mine.rune]} {...{ from, day, words, tag }} />;
  return (
    <main class="table">
      <Still day={day} />
      <section class="welcome">
        <h1 tabIndex={-1}>{words.title}</h1>
        <p>{words.opening}</p>
        <div class="choices">
          <button class="primary" onClick={() => setBag(cast())}>{words.cast}</button>
          <a class="quiet" href="#/about">{words.about}</a>
        </div>
      </section>
    </main>
  );
}

function Reading({ drawn: { rune, reversed, piece }, text, day, words, tag, from }: {
  drawn: Drawn; text: Text; day: string; words: Words; tag: string; from?: DOMRect | null;
}) {
  const { heading, specimen, fresh } = useArrival(from, { piece, rune });
  const { sign, legend, now, source } = story(text, reversed);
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
      <article>
        {legend.split("\n\n").map((part) => <p key={part}>{part}</p>)}
        <p class="closing">{now}</p>
        <Origin origin={text.origin} source={source} words={words} />
      </article>
      <div class="actions">
        <Share picture={picture} words={words} />
        <div class="foot">
          <p class="until">{words.until}</p>
          <a class="quiet" href="#/about">{words.about}</a>
        </div>
      </div>
    </main>
  );
}
