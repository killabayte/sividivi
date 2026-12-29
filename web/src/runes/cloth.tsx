import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Slip } from "../slip.tsx";
import { ids, runes, type Rune } from "./runes.ts";

/** How a drawn slip lies. */
export const tilt = -5;

// Where the 24 slips come to rest: across, down and turn on a phone (366 by 434), then on a wide table (820 by 442).
const places = [
  [38, 66, -28, 55, 81, -31], [117, 42, 18, 194, 55, 14], [181, 75, -74, 323, 64, 54], [257, 41, 23, 468, 60, -21],
  [318, 67, -13, 636, 64, 28], [49, 148, 8, 758, 100, -52], [110, 130, -24, 137, 149, 55], [178, 156, 41, 262, 154, -9],
  [251, 135, -14, 399, 147, 30], [322, 152, 52, 563, 144, -43], [57, 235, -72, 680, 183, 12], [135, 221, -5, 56, 239, 14],
  [220, 221, -16, 212, 234, -47], [304, 218, -62, 337, 245, -16], [39, 303, 23, 489, 218, 14], [111, 301, -54, 592, 257, 49],
  [184, 315, 14, 765, 274, -19], [248, 292, -29, 132, 326, -13], [320, 294, 16, 274, 348, 63], [45, 383, -65, 404, 326, 35],
  [125, 379, 11, 506, 359, -17], [195, 396, -78, 634, 357, 16], [266, 388, 23, 723, 383, 51], [327, 374, -14, 53, 377, 33],
] as const;

const scattered = places.map(([x, y, turn, wideX, wideY, wideTurn]) => ({
  "--x": `${x / 3.66}%`, "--y": `${y / 4.34}%`, "--a": `${turn}deg`,
  "--wide-x": `${wideX / 8.2}%`, "--wide-y": `${wideY / 4.42}%`, "--wide-a": `${wideTurn}deg`,
  "--fx": `${(183 - x) * 0.6}px`, "--fy": `${(217 - y) * 0.6}px`,
}));

const tilts = [-24, 12, -65, 24, -9, 8, -21, 43, -14, 17, -36, -5, -14, -61, 12, 33, -24, 11, -54, 17, -17, 10, -16, 26];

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

/** The slips that are left, in rows, each a little off its place. */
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

/** The slips face down. One touch turns one of them. With `spread` they lie in rows below what is given as children. */
export function Cloth({ bag, title, slip, spread = false, children, onTouch, onTurned }: {
  bag: Rune[]; title: ComponentChildren; slip: string; spread?: boolean; children?: ComponentChildren; onTouch: (rune: Rune) => boolean; onTurned: (place: DOMRect | null) => void;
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
    const [cloth, here] = [casting.current!, button].map((element) => element.getBoundingClientRect());
    button.style.setProperty("--dx", `${cloth!.x + cloth!.width / 2 - here!.x - here!.width / 2}px`);
    button.style.setProperty("--dy", `${cloth!.y + cloth!.height / 2 - here!.y - here!.height / 2}px`);
    setTouched(index);
  };

  return (
    <main class={`scatter${touched === undefined ? "" : " turned"}`}>
      {children}
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      <div class={`${spread ? "spread" : "casting"}${landed ? "" : " falling"}`} ref={casting}>
        {(spread ? rows(bag.length) : scattered).map((style, i) => (
          <button
            class={i === touched ? "cast picked" : "cast"}
            aria-label={`${slip} ${i + 1}`}
            disabled={!landed || touched !== undefined}
            style={{ ...style, "--late": `${((i * 7) % bag.length) * 20}ms` }}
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

/** A drawn slip comes to its place from where it was turned, and the words rise around it. */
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
    const to = specimen.current!.getBoundingClientRect();
    style.setProperty("--across", `${from.x + from.width / 2 - to.x - to.width / 2}px`);
    style.setProperty("--down", `${from.y + from.height / 2 - to.y - to.height / 2}px`);
    style.setProperty("--from", `${from.width / to.width}`);
  }, []);
  return { heading, specimen, fresh };
}
