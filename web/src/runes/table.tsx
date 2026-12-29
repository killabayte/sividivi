import { useEffect, useLayoutEffect, useState } from "preact/hooks";
import { About } from "../about.tsx";
import type { Words } from "../language.ts";
import { load, save } from "../store.ts";
import { Cloth, tilt, useArrival } from "./cloth.tsx";
import { shuffle, today } from "./draw.ts";
import { day as draw } from "./picture.ts";
import { ids, runes, type Rune, type Text } from "./runes.ts";
import { address, Share, usePicture } from "./share.tsx";
import { Origin } from "./origin.tsx";
import { Still } from "./still.tsx";
import { Stone } from "./stone.tsx";
import { isPiece, usual, type Piece } from "./stones.ts";

type Drawn = { rune: Rune; piece: Piece };
type Kept = Drawn & { day: string };
const isKept = (value: unknown): value is Omit<Kept, "piece"> & { piece?: unknown } => {
  const { day, rune } = (value ?? {}) as Partial<Kept>;
  return typeof day === "string" && typeof rune === "string" && Object.hasOwn(runes, rune);
};
/** The last rune, also when its day is over: only the next draw writes over it, so no tab can erase the rune of another. */
const recall = (): Kept | null => {
  const kept = load("runes.day", null, isKept);
  return kept && { ...kept, piece: isPiece(kept.piece) ? kept.piece : usual(kept.rune) };
};

/** 31 December 2026, in the words of the reader and without the short "year" that some languages add. */
const written = (day: string, tag: string) =>
  new Intl.DateTimeFormat(tag === "en" ? "en-GB" : tag, { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00`)).replace(/\s\p{L}\.$/u, "");

type Saying = { day: string; words: Words; tag: string; texts: Record<Rune, Text> };

/** The rune of one day. At midnight the whole table is set anew, whatever was going on: `key` is the day. */
export function Runes({ day, look, season, about, words, tag, texts }: Saying & { look: () => void; season: boolean; about: boolean }) {
  const [kept, setKept] = useState(recall);
  const [cloth, setCloth] = useState<{ friend: boolean; bag: Rune[] }>();
  const [guest, setGuest] = useState<Drawn>();
  // Where the stone lay when it was turned, so that the reading can take it over from there. Null without motion.
  const [from, setFrom] = useState<DOMRect | null>();
  const mine = kept?.day === day ? kept : undefined;

  useEffect(() => {
    const follow = () => setKept(recall());
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, []);

  // About lies over the table, so a friend finds the rune again that nothing else remembers. It does not fly in twice,
  // and a stone that was turning when About came has turned.
  useLayoutEffect(() => {
    if (!about) return;
    setFrom(undefined);
    if (cloth && (cloth.friend ? guest : mine)) setCloth(undefined);
  }, [about, cloth, guest, mine]);

  const cast = (friend: boolean) => setCloth({ friend, bag: shuffle(ids) });
  /** Says whether the touched stone may turn. */
  const touch = (rune: Rune, piece: Piece): boolean => {
    if (today() !== day) {
      look();
      return false;
    }
    if (cloth!.friend) {
      setGuest({ rune, piece });
      return true;
    }
    // Another tab may have drawn since. The oracle answers once.
    const before = recall();
    if (before?.day === day) {
      setKept(before);
      setFrom(null);
      setCloth(undefined);
      return false;
    }
    const drawn = { day, rune, piece };
    save("runes.day", drawn);
    setKept(drawn);
    return true;
  };

  if (about) return <About words={words} />;
  if (cloth)
    return (
      <Cloth
        bag={cloth.bag}
        title={cloth.friend ? words.friendTouch : words.touch}
        label={words.slip}
        onTouch={touch}
        onTurned={(place) => {
          setFrom(place);
          setCloth(undefined);
        }}
      />
    );
  if (guest)
    return (
      <Reading key="guest" title={words.friend} drawn={guest} text={texts[guest.rune]} from={from} {...{ day, words, tag }}>
        <button class="secondary" onClick={() => { setFrom(null); setGuest(undefined); }}>{words.back}</button>
      </Reading>
    );
  if (mine)
    return (
      <Reading key="mine" title={words.day} until={words.until} drawn={mine} text={texts[mine.rune]} from={from} {...{ day, words, tag }}>
        <button class="secondary" onClick={() => cast(true)}>{words.pass}</button>
        {season && <a class="secondary" href="#/year">{words.table}</a>}
      </Reading>
    );
  return (
    <main class={season ? "table season" : "table"}>
      <Still season={season} />
      <section class="welcome">
        <h1 tabIndex={-1}>{words.title}</h1>
        <p>{words.opening}</p>
        <div class="choices">
          <button class="primary" onClick={() => cast(false)}>{season ? words.day : words.cast}</button>
          {season && <a class="secondary" href="#/year">{words.table}</a>}
          <a class="quiet" href="#/about">{words.about}</a>
        </div>
      </section>
    </main>
  );
}

function Reading({ title, until, drawn: { rune, piece }, text, day, words, tag, from, children }: {
  title: string; until?: string; drawn: Drawn; text: Text; day: string; words: Words; tag: string;
  from?: DOMRect | null; children: preact.ComponentChildren;
}) {
  const { heading, specimen, fresh } = useArrival(from);
  // Nothing moves any more when the picture is drawn, so it cannot hold up a motion.
  const picture = usePicture(`SiviDivi-${rune}.jpg`, fresh ? undefined : `${day} ${rune} ${tag}`, () =>
    draw({
      kind: words.day, name: text.name, sign: text.sign, legend: text.legend, closing: text.now,
      rune, piece, date: written(day, tag), address,
    }));
  return (
    <main class={fresh ? "reading fresh" : "reading"}>
      <div class="reading-head">
        <p class="kind" id="kind">{title}</p>
        <div class="specimen" ref={specimen}><Stone piece={piece} rune={rune} turn={tilt} /></div>
        <h1 ref={heading} tabIndex={-1} aria-describedby="kind">{text.name}</h1>
        <p class="sign">{text.sign}</p>
      </div>
      <article>
        <p>{text.legend}</p>
        <p class="closing">{text.now}</p>
        <Origin text={text} words={words} />
      </article>
      <div class="actions">
        <Share picture={picture} words={words}>{children}</Share>
        <div class="foot">
          {until && <p class="until">{until}</p>}
          <a class="quiet" href="#/about">{words.about}</a>
        </div>
      </div>
    </main>
  );
}
