import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { Slip } from "../slip.tsx";
import { ids, runes, type Rune } from "./runes.ts";

/** How a drawn slip lies. */
export const tilt = -5;

// Where the 25 slips come to rest: across, down and turn on a phone (366 by 434), then on a wide table (820 by 442).
const places = [
  [68, 79, 33, 46, 88, 29], [130, 47, -61, 137, 73, -53], [205, 61, 26, 236, 64, 23], [289, 58, 34, 321, 93, 31],
  [40, 156, -13, 404, 86, -12], [122, 123, 54, 494, 93, 59], [194, 143, -37, 601, 93, -30], [257, 120, 16, 690, 93, 16],
  [321, 118, 17, 774, 55, 15], [96, 192, -38, 54, 241, -41], [152, 214, -26, 153, 239, -21], [235, 210, 54, 265, 223, 38],
  [303, 185, -57, 365, 216, -59], [40, 254, -38, 466, 197, -34], [102, 280, 24, 574, 209, 20], [203, 273, 57, 677, 206, 53],
  [264, 276, -20, 761, 243, -20], [328, 261, 18, 50, 348, 15], [51, 340, 28, 154, 389, 21], [145, 330, 20, 258, 378, 18],
  [223, 337, -15, 368, 370, -16], [302, 342, 29, 464, 373, 25], [193, 390, -53, 566, 363, -49], [100, 384, -8, 660, 353, -6],
  [254, 396, 51, 772, 376, 45],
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
