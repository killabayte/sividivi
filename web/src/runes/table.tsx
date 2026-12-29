import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Words } from "../language.ts";
import { Slip } from "../slip.tsx";
import { load, save } from "../store.ts";
import { shuffle, today } from "./draw.ts";
import { runes, type Rune, type Text } from "./runes.ts";

const ids = Object.keys(runes) as Rune[];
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
const isKept = (value: unknown): value is Kept | null => {
  if (value === null) return true;
  const { day, rune } = value as Partial<Kept>;
  return typeof day === "string" && typeof rune === "string" && Object.hasOwn(runes, rune);
};
const recall = () => load<Kept | null>("runes.day", null, isKept);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Today by the clock of the device, also when the page stays open past midnight. */
function useToday(): string {
  const [day, setDay] = useState(today);
  useEffect(() => {
    const look = () => setDay(today());
    const timer = setInterval(look, 5000);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return day;
}

export function Runes({ words, texts }: { words: Words; texts: Record<Rune, Text> }) {
  const day = useToday();
  const [kept, setKept] = useState(recall);
  const [cloth, setCloth] = useState<{ friend: boolean; bag: Rune[] }>();
  const [guest, setGuest] = useState<Rune>();
  // Where the slip lay when it was turned, so that the reading can take it over from there. Null without motion.
  const [from, setFrom] = useState<DOMRect | null>();
  const mine = kept?.day === day ? kept.rune : undefined;

  const cast = (friend: boolean) => {
    const before = recall();
    // Another tab may have asked already. The oracle answers once.
    if (!friend && before?.day === today()) return setKept(before);
    setCloth({ friend, bag: shuffle(ids) });
  };
  const draw = (rune: Rune) => {
    if (cloth!.friend) return setGuest(rune);
    const drawn = { day: today(), rune };
    save("runes.day", drawn);
    setKept(drawn);
  };

  if (cloth)
    return (
      <Cloth
        bag={cloth.bag}
        title={cloth.friend ? words.friendTouch : words.touch}
        slip={words.slip}
        onTouch={draw}
        onTurned={(place) => {
          setFrom(place);
          setCloth(undefined);
        }}
      />
    );
  if (guest)
    return (
      <Reading key="guest" title={words.friend} rune={guest} text={texts[guest]} words={words} from={from}>
        <button class="secondary" onClick={() => { setFrom(null); setGuest(undefined); }}>{words.back}</button>
      </Reading>
    );
  if (mine)
    return (
      <Reading key="mine" title={words.day} rune={mine} text={texts[mine]} words={words} from={from}>
        <button class="secondary" onClick={() => cast(true)}>
          <svg class="icon" viewBox="0 0 32 32" aria-hidden="true">
            <path d="m3 20 7-3h8a2.1 2.1 0 0 1 0 4h-5m7-1 6-3c3-1.5 5 1 2 3.5L18 27H9l-6 2" />
            <rect x="12" y="2" width="8" height="11" rx="1.5" transform="rotate(13 16 7)" />
          </svg>
          {words.pass}
        </button>
        <p class="until">{words.until}</p>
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
        <h1>{words.title}</h1>
        <p>{words.opening}</p>
        <button class="primary" onClick={() => cast(false)}>{words.cast}</button>
      </section>
    </main>
  );
}

function Cloth({ bag, title, slip, onTouch, onTurned }: {
  bag: Rune[]; title: string; slip: string; onTouch: (rune: Rune) => void; onTurned: (place: DOMRect | null) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const once = useRef(false);
  const [touched, setTouched] = useState<number>();
  useLayoutEffect(() => {
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
  }, []);

  const touch = (index: number, button: HTMLElement) => {
    if (once.current) return;
    once.current = true;
    onTouch(bag[index]!);
    if (calm()) return onTurned(null);
    const table = button.parentElement!;
    button.style.setProperty("--dx", `${table.clientWidth / 2 - button.offsetLeft}px`);
    button.style.setProperty("--dy", `${table.clientHeight / 2 - button.offsetTop}px`);
    setTouched(index);
  };

  return (
    <main class={touched === undefined ? "scatter" : "scatter turned"}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <div class="casting">
        {places.map(([x, y, turn, wideX, wideY, wideTurn], i) => (
          <button
            class={i === touched ? "cast picked" : "cast"}
            aria-label={`${slip} ${i + 1}`}
            style={{
              "--x": `${x / 3.66}%`, "--y": `${y / 4.34}%`, "--a": `${turn}deg`,
              "--wide-x": `${wideX / 8.2}%`, "--wide-y": `${wideY / 4.42}%`, "--wide-a": `${wideTurn}deg`,
              "--fx": `${(183 - x) * 0.6}px`, "--fy": `${(217 - y) * 0.6}px`, "--late": `${((i * 7) % 24) * 20}ms`,
            }}
            onClick={(event) => touch(i, event.currentTarget)}
          >
            <span class="lift">
              <span
                class="flip"
                onAnimationEnd={(event) => event.animationName === "flip" && onTurned(event.currentTarget.getBoundingClientRect())}
              >
                <span class="face"><Slip cut={i} /></span>
                {i === touched && <span class="face front"><Slip cut={i} glyph={runes[bag[i]!].glyph} turn={tilt} /></span>}
              </span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

function Reading({ title, rune, text, words, from, children }: {
  title: string; rune: Rune; text: Text; words: Words; from?: DOMRect | null; children: preact.ComponentChildren;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const specimen = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (from === undefined) return;
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    if (from === null) return;
    const to = specimen.current!.getBoundingClientRect();
    const across = from.x + from.width / 2 - to.x - to.width / 2;
    const down = from.y + from.height / 2 - to.y - to.height / 2;
    specimen.current!.animate(
      [{ transform: `translate(${across}px, ${down}px) scale(${from.width / to.width})` }, { transform: "none" }],
      { duration: 560, easing: "cubic-bezier(.3, 0, .2, 1)" },
    );
  }, []);
  return (
    <main class={from === undefined ? "reading" : "reading fresh"}>
      <p class="kind">{title}</p>
      <div class="specimen" ref={specimen}><Slip cut={ids.indexOf(rune)} glyph={runes[rune].glyph} turn={tilt} /></div>
      <h1 ref={heading} tabIndex={-1}>{text.name}</h1>
      <p class="sign">{text.sign}</p>
      <article>
        <p>{text.essence}</p>
        <p>{text.day}</p>
        <h2>{words.question}</h2>
        <p class="thought">{text.question}</p>
      </article>
      <div class="actions">{children}</div>
    </main>
  );
}
