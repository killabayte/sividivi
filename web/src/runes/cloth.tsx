import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { play } from "../sound.ts";
import type { Side } from "./runes.ts";
import { Stone } from "./stone.tsx";
import { gathered, pieces, type Piece } from "./stones.ts";

/** What a person has drawn: a rune, its side and the find it is on. */
export type Drawn = Side & { piece: Piece };

/** How a drawn stone lies. */
export const tilt = -5;

// Where the 25 finds come to rest, in the order of `pieces`: across, down and turn on a phone (366 by 434), then on a
// wide table (820 by 442).
const places = [
  [68, 79, 33, 157, 85, 42], [130, 47, -61, 359, 98, -65], [205, 61, 26, 366, 247, 25], [289, 58, 34, 675, 58, 24],
  [40, 156, -13, 59, 56, -12], [122, 123, 54, 266, 65, 46], [194, 143, -37, 564, 242, -35], [257, 120, 16, 573, 96, 16],
  [321, 118, 17, 772, 69, 10], [93, 193, -38, 160, 244, -28], [152, 214, -26, 360, 392, -21], [235, 210, 54, 461, 50, 50],
  [303, 185, -57, 775, 176, -56], [40, 254, -38, 46, 193, -42], [102, 280, 24, 261, 207, 23], [203, 273, 57, 673, 208, 67],
  [264, 276, -20, 776, 399, -15], [328, 261, 18, 776, 289, 11], [51, 340, 28, 44, 351, 40], [145, 330, 20, 257, 350, 30],
  [223, 337, -15, 465, 196, -5], [302, 342, 29, 660, 355, 18], [193, 390, -53, 457, 359, -58], [100, 384, -8, 159, 392, -12],
  [254, 396, 51, 560, 380, 51],
] as const;

const scattered = places.map(([x, y, turn, wideX, wideY, wideTurn]) => ({
  "--x": `${x / 3.66}%`, "--y": `${y / 4.34}%`, "--a": `${turn}deg`,
  "--wide-x": `${wideX / 8.2}%`, "--wide-y": `${wideY / 4.42}%`, "--wide-a": `${wideTurn}deg`,
  "--fx": `${(183 - x) * 0.6}px`, "--fy": `${(217 - y) * 0.6}px`,
}));

/** When the 25 stones land, in milliseconds: at the knocks of `fall.m4a`, several at a loud one. */
const knocks = [400, 400, 400, 450, 550, 550, 600, 680, 750, 880, 880, 980, 980, 1050, 1100, 1190, 1280, 1280, 1360, 1360, 1420, 1530, 1680, 1740, 1780];
/** How long a stone flies before it touches the cloth, see `fall` in style.css. */
const flight = 350;

/** When everything inside lies still, also when the motion was cut short or there is none. */
const still = (element: Element) => Promise.allSettled(element.getAnimations({ subtree: true }).map((motion) => motion.finished));

const wooden: Piece[] = ["oak", "yew", "ash", "driftwood", "birch"];
/** A drawn stone lies in its place. The blank rune is always on Odin's stone. */
export const land = ({ piece, rune }: Pick<Drawn, "piece" | "rune">) => play(wooden.includes(piece) && rune !== "blank" ? "wood" : "stone");

/**
 * The stones face down, `bag` holds the rune of each. A touch turns one of them. A single one rises and comes nearer,
 * several turn where they lie, one after another. `places` says what each is drawn for, `touched` which were taken.
 */
export function Cloth({ bag, touched, title, places, label, name, onTouch, onTurned }: {
  bag: Side[]; touched: number[]; title: string; places: string[]; label: string; name: (side: Side) => string;
  onTouch: (touched: number[], drawn: Drawn[]) => boolean; onTurned: (place: DOMRect | null) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const casting = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"coming" | "falling" | "landed">("coming");
  // How many lie face up. The next stone can be taken when the last one has turned.
  const [open, setOpen] = useState(touched.length);
  const gone = useRef(false);
  const alone = places.length === 1, full = touched.length === places.length;

  // The stones fall when they are all here, or when it has taken too long. They can be touched when they have landed.
  useLayoutEffect(() => {
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    const late = setTimeout(() => setState("falling"), 6000);
    gathered.then(() => {
      clearTimeout(late);
      setState((now) => (now === "coming" ? "falling" : now));
    });
    return () => {
      clearTimeout(late);
      gone.current = true;
    };
  }, []);
  useLayoutEffect(() => {
    if (state !== "falling") return;
    still(casting.current!).then(() => setState("landed"));
    // A fall that is cut short is silent at once. Without motion they lie there from the start, and one knock is enough.
    if (casting.current!.firstElementChild!.getAnimations().length) return play("fall");
    play("stone");
  }, [state]);

  // The reading follows the last turn. It also follows when the turn is cut short or there is none.
  useLayoutEffect(() => {
    if (touched.length === open) return;
    const index = touched.at(-1)!;
    const flip = casting.current!.children[index]!.querySelector(".flip")!;
    const turned = (place: DOMRect | null) => {
      if (gone.current) return;
      setOpen(touched.length);
      if (!place) land({ ...bag[index]!, piece: pieces[index]! });
      if (alone) onTurned(place);
      // The last of several is seen for a moment too.
      else if (full) setTimeout(() => gone.current || onTurned(null), 1100);
    };
    const turn = flip.getAnimations()[0];
    play("touch");
    if (turn) turn.finished.then(() => turned(alone ? flip.querySelector(".front .stone > :first-child")!.getBoundingClientRect() : null), () => turned(null));
    else turned(null);
  }, [touched]);

  const touch = (index: number, button: HTMLElement) => {
    const next = [...touched, index];
    if (open < touched.length || touched.includes(index)) return;
    if (!onTouch(next, next.map((i) => ({ ...bag[i]!, piece: pieces[i]! }))) || !alone) return;
    const [table, cloth, here] = [casting.current!.parentElement!, casting.current!, button].map((element) => element.getBoundingClientRect());
    button.style.setProperty("--dx", `${table!.x + table!.width / 2 - here!.x - here!.width / 2}px`);
    button.style.setProperty("--dy", `${cloth!.y + cloth!.height / 2 - here!.y - here!.height / 2}px`);
  };

  return (
    <main class={`scatter${alone ? "" : " several"}${full ? " turned" : ""}`}>
      <div class="ask">
        <h1 ref={heading} tabIndex={-1} aria-describedby={alone ? undefined : "place"}>{title}</h1>
        {!alone && <p id="place" aria-live="polite">{places[Math.min(open, places.length - 1)]}</p>}
      </div>
      <div class={`casting${state === "landed" ? "" : ` ${state}`}`} ref={casting}>
        {scattered.map((style, i) => {
          const picked = touched.includes(i);
          return (
            <button
              class={picked ? "cast picked" : "cast"}
              aria-label={picked ? name(bag[i]!) : `${label} ${i + 1}`}
              aria-disabled={picked}
              disabled={state !== "landed" || full}
              style={{ ...style, "--late": `${knocks[(i * 7) % knocks.length]! - flight}ms` }}
              onClick={(event) => touch(i, event.currentTarget)}
            >
              <span class="lift">
                <span class="flip">
                  <span class="face"><Stone piece={pieces[i]!} number={i + 1} /></span>
                  {picked && <span class="face front"><Stone piece={pieces[i]!} {...bag[i]!} number={i + 1} turn={tilt} /></span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
}

/** A drawn stone comes to its place from where it was turned, and the words rise around it. */
export function useArrival(from: DOMRect | null | undefined, drawn: Parameters<typeof land>[0]) {
  const heading = useRef<HTMLHeadingElement>(null);
  const specimen = useRef<HTMLDivElement>(null);
  const [fresh, setFresh] = useState(from !== undefined);
  useLayoutEffect(() => {
    if (from === undefined) return;
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    still(specimen.current!.closest("main")!).then(() => setFresh(false));
    if (from === null) return;
    const way = specimen.current!.getAnimations()[0]?.finished ?? Promise.resolve();
    way.then(() => land(drawn), () => {});
    const { style } = specimen.current!;
    const to = specimen.current!.querySelector(".stone > :first-child")!.getBoundingClientRect();
    style.setProperty("--across", `${from.x + from.width / 2 - to.x - to.width / 2}px`);
    style.setProperty("--down", `${from.y + from.height / 2 - to.y - to.height / 2}px`);
    style.setProperty("--from", `${from.height / (to.height || from.height)}`);
  }, []);
  return { heading, specimen, fresh };
}
