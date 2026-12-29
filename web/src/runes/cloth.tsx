import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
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

const tilts = [-24, 12, -65, 24, -9, 8, -21, 43, -14, 17, -36, -5, -14, -61, 12, 33, -24, 11, -54, 17, -17, 10, -16, 26, -8];

/** Even rows of at most `across`: the width of each place, and how far it is from the middle of the cloth, from -0.5 to 0.5. */
export function seats(total: number, across: number) {
  const count = Math.ceil(total / across);
  const all: { width: string; x: number; y: number }[] = [];
  for (let row = 0; row < count; row++) {
    const inRow = Math.round(((row + 1) * total) / count) - all.length;
    for (let i = 0; i < inRow; i++) all.push({ width: `${99.9 / inRow}%`, x: (i + 0.5) / inRow - 0.5, y: (row + 0.5) / count - 0.5 });
  }
  return all;
}

/** The stones that are left, in rows, each a little off its place. */
function rows(total: number) {
  const wide = seats(total, 8);
  return seats(total, 5).map(({ width, x, y }, i) => ({
    "--seat": width, "--wide-seat": wide[i]!.width, "--a": `${tilts[i]}deg`, "--wide-a": `${tilts[i]}deg`,
    "--off-x": `${[0, -3, 1, 2, -1, 3, 0][i % 7]}px`, "--off-y": `${[3, -4, 2, -3, 4, -2, 1][i % 7]}px`,
    "--fx": `${x * -220}px`, "--fy": `${y * -260}px`,
  }));
}

/** When everything inside lies still, also when the motion was cut short or there is none. */
const still = (element: Element) => Promise.allSettled(element.getAnimations({ subtree: true }).map((motion) => motion.finished));

/**
 * The stones face down, `bag` holds the rune of each. One touch turns one of them. With `spread` they lie in rows below
 * what is given as children.
 */
export function Cloth({ bag, stones = pieces, title, label, spread = false, children, onTouch, onTurned }: {
  bag: Side[]; stones?: Piece[]; title: ComponentChildren; label: string; spread?: boolean; children?: ComponentChildren;
  onTouch: (drawn: Drawn) => boolean; onTurned: (place: DOMRect | null) => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const casting = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"coming" | "falling" | "landed">("coming");
  const [touched, setTouched] = useState<number>();

  // The stones fall when they are all here, or when it has taken too long. They can be touched when they have landed.
  useLayoutEffect(() => {
    scrollTo(0, 0);
    heading.current!.focus({ preventScroll: true });
    const late = setTimeout(() => setState("falling"), 6000);
    gathered.then(() => {
      clearTimeout(late);
      setState((now) => (now === "coming" ? "falling" : now));
    });
    return () => clearTimeout(late);
  }, []);
  useLayoutEffect(() => {
    if (state === "falling") still(casting.current!).then(() => setState("landed"));
  }, [state]);

  // The reading follows the turn. It also follows when the turn is cut short or there is none.
  useLayoutEffect(() => {
    if (touched === undefined) return;
    let gone = false;
    const flip = casting.current!.querySelector(".picked .flip")!;
    const turned = (place: DOMRect | null) => gone || onTurned(place);
    const turn = flip.getAnimations()[0];
    if (turn) turn.finished.then(() => turned(flip.querySelector(".front .stone > :first-child")!.getBoundingClientRect()), () => turned(null));
    else turned(null);
    return () => {
      gone = true;
    };
  }, [touched]);

  const touch = (index: number, button: HTMLElement) => {
    if (!onTouch({ ...bag[index]!, piece: stones[index]! })) return;
    const [cloth, here] = [casting.current!, button].map((element) => element.getBoundingClientRect());
    button.style.setProperty("--dx", `${cloth!.x + cloth!.width / 2 - here!.x - here!.width / 2}px`);
    button.style.setProperty("--dy", `${cloth!.y + cloth!.height / 2 - here!.y - here!.height / 2}px`);
    setTouched(index);
  };

  return (
    <main class={`scatter${touched === undefined ? "" : " turned"}`}>
      {children}
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <div class={`${spread ? "spread" : "casting"}${state === "landed" ? "" : ` ${state}`}`} ref={casting}>
        {(spread ? rows(bag.length) : scattered).map((style, i) => (
          <button
            class={i === touched ? "cast picked" : "cast"}
            aria-label={`${label} ${i + 1}`}
            disabled={state !== "landed" || touched !== undefined}
            style={{ ...style, "--late": `${((i * 7) % bag.length) * 20}ms` }}
            onClick={(event) => touch(i, event.currentTarget)}
          >
            <span class="lift">
              <span class="flip">
                <span class="face"><Stone piece={stones[i]!} number={i + 1} /></span>
                {i === touched && <span class="face front"><Stone piece={stones[i]!} {...bag[i]!} turn={tilt} /></span>}
              </span>
            </span>
          </button>
        ))}
      </div>
    </main>
  );
}

/** A drawn stone comes to its place from where it was turned, and the words rise around it. */
export function useArrival(from: DOMRect | null | undefined) {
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
    const to = specimen.current!.querySelector(".stone > :first-child")!.getBoundingClientRect();
    style.setProperty("--across", `${from.x + from.width / 2 - to.x - to.width / 2}px`);
    style.setProperty("--down", `${from.y + from.height / 2 - to.y - to.height / 2}px`);
    style.setProperty("--from", `${from.height / (to.height || from.height)}`);
  }, []);
  return { heading, specimen, fresh };
}
