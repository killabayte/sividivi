import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { About } from "../about.tsx";
import type { Words } from "../language.ts";
import { Slip } from "../slip.tsx";
import { load, save } from "../store.ts";
import { shuffle, today } from "./draw.ts";
import { picture as draw } from "./picture.ts";
import { ids, runes, type Rune, type Text } from "./runes.ts";
import { address, Share, usePicture } from "./share.tsx";

/** How a drawn slip lies. */
const tilt = -5;

/** The slips in front of the pouch: Algiz, Raido and Gebo. */
const opening = [
  { glyph: runes.algiz.glyph, cut: 0, turn: 11 },
  { glyph: runes.raido.glyph, cut: 1, turn: -16 },
  { glyph: runes.gebo.glyph, cut: 2, turn: 18 },
];

// Where the 24 slips come to rest: across, down and turn on a phone (366 by 434), then on a wide table (820 by 442).
const places = [
  [38, 66, -28, 55, 81, -31], [117, 42, 18, 194, 55, 14], [181, 75, -74, 323, 64, 54], [257, 41, 23, 468, 60, -21],
  [318, 67, -13, 636, 64, 28], [49, 148, 8, 758, 100, -52], [110, 130, -24, 137, 149, 55], [178, 156, 41, 262, 154, -9],
  [251, 135, -14, 399, 147, 30], [322, 152, 52, 563, 144, -43], [57, 235, -72, 680, 183, 12], [135, 221, -5, 56, 239, 14],
  [220, 221, -16, 212, 234, -47], [304, 218, -62, 337, 245, -16], [39, 303, 23, 489, 218, 14], [111, 301, -54, 592, 257, 49],
  [184, 315, 14, 765, 274, -19], [248, 292, -29, 132, 326, -13], [320, 294, 16, 274, 348, 63], [45, 383, -65, 404, 326, 35],
  [125, 379, 11, 506, 359, -17], [195, 396, -78, 634, 357, 16], [266, 388, 23, 723, 383, 51], [327, 374, -14, 53, 377, 33],
] as const;

type Kept = { day: string; rune: Rune };
const isKept = (value: unknown): value is Kept => {
  const { day, rune } = (value ?? {}) as Partial<Kept>;
  return typeof day === "string" && typeof rune === "string" && Object.hasOwn(runes, rune);
};
/** The last rune, also when its day is over: only the next draw writes over it, so no tab can erase the rune of another. */
const recall = () => load<Kept | null>("runes.day", null, isKept);

/** When everything inside lies still, also when the motion was cut short or there is none. */
const still = (element: Element) => Promise.allSettled(element.getAnimations({ subtree: true }).map((motion) => motion.finished));

/** Today by the clock of the device, and a way to look at the clock again. */
function useToday(): [string, () => void] {
  const [day, setDay] = useState(today);
  const look = () => setDay(today());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      look();
      clearTimeout(timer);
      const now = new Date();
      timer = setTimeout(wait, +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - +now);
    };
    wait();
    // A sleeping device is late with its timers.
    document.addEventListener("visibilitychange", wait);
    addEventListener("pageshow", wait);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
      removeEventListener("pageshow", wait);
    };
  }, []);
  return [day, look];
}

/** 31 December 2026, in the words of the reader and without the short "year" that some languages add. */
const written = (day: string, tag: string) =>
  new Intl.DateTimeFormat(tag === "en" ? "en-GB" : tag, { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00`)).replace(/\s\p{L}\.$/u, "");

type Saying = { words: Words; tag: string; texts: Record<Rune, Text> };

/** At midnight the whole table is set anew, whatever was going on. */
export function Runes(saying: Saying & { about: boolean }) {
  const [day, look] = useToday();
  return <Day key={day} day={day} look={look} {...saying} />;
}

function Day({ day, look, about, words, tag, texts }: Saying & { day: string; look: () => void; about: boolean }) {
  const [kept, setKept] = useState(recall);
  const [cloth, setCloth] = useState<{ friend: boolean; bag: Rune[] }>();
  const [guest, setGuest] = useState<Rune>();
  // Where the slip lay when it was turned, so that the reading can take it over from there. Null without motion.
  const [from, setFrom] = useState<DOMRect | null>();
  const mine = kept?.day === day ? kept.rune : undefined;

  useEffect(() => {
    const follow = () => setKept(recall());
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, []);

  // About lies over the table, so a friend finds the rune again that nothing else remembers. It does not fly in twice,
  // and a slip that was turning when About came has turned.
  useLayoutEffect(() => {
    if (!about) return;
    setFrom(undefined);
    if (cloth && (cloth.friend ? guest : mine)) setCloth(undefined);
  }, [about, cloth, guest, mine]);

  const cast = (friend: boolean) => setCloth({ friend, bag: shuffle(ids) });
  /** Says whether the touched slip may turn. */
  const touch = (rune: Rune): boolean => {
    if (today() !== day) {
      look();
      return false;
    }
    if (cloth!.friend) {
      setGuest(rune);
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
    const drawn = { day, rune };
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
        slip={words.slip}
        onTouch={touch}
        onTurned={(place) => {
          setFrom(place);
          setCloth(undefined);
        }}
      />
    );
  if (guest)
    return (
      <Reading key="guest" title={words.friend} rune={guest} text={texts[guest]} from={from} {...{ day, words, tag }}>
        <button class="secondary" onClick={() => { setFrom(null); setGuest(undefined); }}>{words.back}</button>
      </Reading>
    );
  if (mine)
    return (
      <Reading key="mine" title={words.day} until={words.until} rune={mine} text={texts[mine]} from={from} {...{ day, words, tag }}>
        <button class="secondary" onClick={() => cast(true)}>{words.pass}</button>
      </Reading>
    );
  return (
    <main class="table">
      <div class="still" aria-hidden="true">
        <div class="arrangement">
          <div class="pouch" />
          {opening.map((slip) => <div class="hero-piece"><Slip {...slip} /></div>)}
        </div>
        <div class="oats" />
      </div>
      <section class="welcome">
        <h1 tabIndex={-1}>{words.title}</h1>
        <p>{words.opening}</p>
        <button class="primary" onClick={() => cast(false)}>{words.cast}</button>
        <a class="quiet" href="#/about">{words.about}</a>
      </section>
    </main>
  );
}

function Cloth({ bag, title, slip, onTouch, onTurned }: {
  bag: Rune[]; title: string; slip: string; onTouch: (rune: Rune) => boolean; onTurned: (place: DOMRect | null) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const casting = useRef<HTMLDivElement>(null);
  const [landed, setLanded] = useState(false);
  const [touched, setTouched] = useState<number>();

  // A slip can be touched when all of them have landed.
  useLayoutEffect(() => {
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    still(casting.current!).then(() => setLanded(true));
  }, []);

  // The reading follows the turn. It also follows when the turn is cut short or there is none.
  useLayoutEffect(() => {
    if (touched === undefined) return;
    let gone = false;
    const flip = casting.current!.querySelector(".picked .flip")!;
    const turned = (place: DOMRect | null) => gone || onTurned(place);
    const turn = flip.getAnimations()[0];
    if (turn) turn.finished.then(() => turned(flip.getBoundingClientRect()), () => turned(null));
    else turned(null);
    return () => {
      gone = true;
    };
  }, [touched]);

  const touch = (index: number, button: HTMLElement) => {
    if (!onTouch(bag[index]!)) return;
    const { clientWidth, clientHeight } = casting.current!;
    button.style.setProperty("--dx", `${clientWidth / 2 - button.offsetLeft}px`);
    button.style.setProperty("--dy", `${clientHeight / 2 - button.offsetTop}px`);
    setTouched(index);
  };

  return (
    <main class={touched === undefined ? "scatter" : "scatter turned"}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <div class={landed ? "casting" : "casting falling"} ref={casting}>
        {places.map(([x, y, turn, wideX, wideY, wideTurn], i) => (
          <button
            class={i === touched ? "cast picked" : "cast"}
            aria-label={`${slip} ${i + 1}`}
            disabled={!landed || touched !== undefined}
            style={{
              "--x": `${x / 3.66}%`, "--y": `${y / 4.34}%`, "--a": `${turn}deg`,
              "--wide-x": `${wideX / 8.2}%`, "--wide-y": `${wideY / 4.42}%`, "--wide-a": `${wideTurn}deg`,
              "--fx": `${(183 - x) * 0.6}px`, "--fy": `${(217 - y) * 0.6}px`, "--late": `${((i * 7) % 24) * 20}ms`,
            }}
            onClick={(event) => touch(i, event.currentTarget)}
          >
            <span class="lift">
              <span class="flip">
                <span class="face"><Slip cut={i} /></span>
                {i === touched && <span class="face front"><Slip cut={ids.indexOf(bag[i]!)} glyph={runes[bag[i]!].glyph} turn={tilt} /></span>}
              </span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

function Reading({ title, until, rune, text, day, words, tag, from, children }: {
  title: string; until?: string; rune: Rune; text: Text; day: string; words: Words; tag: string;
  from?: DOMRect | null; children: preact.ComponentChildren;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const specimen = useRef<HTMLDivElement>(null);
  const [fresh, setFresh] = useState(from !== undefined);
  useLayoutEffect(() => {
    if (from === undefined) return;
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    still(specimen.current!.closest("main")!).then(() => setFresh(false));
    if (from === null) return;
    const { style } = specimen.current!;
    const to = specimen.current!.getBoundingClientRect();
    style.setProperty("--across", `${from.x + from.width / 2 - to.x - to.width / 2}px`);
    style.setProperty("--down", `${from.y + from.height / 2 - to.y - to.height / 2}px`);
    style.setProperty("--from", `${from.width / to.width}`);
  }, []);
  // Nothing moves any more when the picture is drawn, so it cannot hold up a motion.
  const picture = usePicture(`SiviDivi-${rune}.jpg`, fresh ? undefined : `${day} ${rune} ${tag}`, () =>
    draw({
      kind: words.day, name: text.name, sign: text.sign, line: text.day, question: text.question,
      glyph: runes[rune].glyph, cut: ids.indexOf(rune), date: written(day, tag), address,
    }));
  return (
    <main class={fresh ? "reading fresh" : "reading"}>
      <div class="reading-head">
        <p class="kind" id="kind">{title}</p>
        <div class="specimen" ref={specimen}><Slip cut={ids.indexOf(rune)} glyph={runes[rune].glyph} turn={tilt} /></div>
        <h1 ref={heading} tabIndex={-1} aria-describedby="kind">{text.name}</h1>
        <p class="sign">{text.sign}</p>
      </div>
      <article>
        <p>{text.essence}</p>
        <p>{text.day}</p>
        <h2>{words.question}</h2>
        <p class="thought">{text.question}</p>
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
