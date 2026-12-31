import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { runes, type Rune } from "./runes.ts";
import { face, tall, turning, type Piece } from "./stones.ts";

/**
 * A find on the cloth. Without `rune` it lies face down. It shows itself only whole, a drawn one with its rune. A sign
 * holds its place when it is late: the rune as a letter, or `number` on the back. A numbered one can be touched, and the
 * oval `i` is where: a square would reach over the stones beside it.
 */
export function Stone({ piece, rune, reversed = false, number, turn = 0, turnable = false }: {
  piece: Piece; rune?: Rune; reversed?: boolean; number?: number; turn?: number; turnable?: boolean;
}) {
  const what = `${piece} ${rune} ${reversed} ${turnable}`;
  const photo = useRef<HTMLImageElement>(null);
  const cut = useRef<HTMLCanvasElement>(null);
  const quarter = useRef<HTMLCanvasElement>(null), half = useRef<HTMLCanvasElement>(null);
  /** What is drawn now, and how wide it is for its height. */
  const [here, setHere] = useState<{ what: string; shape: number }>();
  useLayoutEffect(() => {
    let gone = false;
    const view = turnable && rune ? turning(piece, rune, quarter.current!, half.current!) : face(piece, rune && { rune, reversed });
    view.then((thing) => {
      if (gone) return;
      if (thing instanceof HTMLImageElement) photo.current!.src = thing.src;
      else {
        const canvas = cut.current!;
        canvas.width = thing.width;
        canvas.height = thing.height;
        canvas.getContext("2d")!.drawImage(thing, 0, 0);
      }
      setHere({ what, shape: thing.width / thing.height });
    }).catch(() => {});
    return () => {
      gone = true;
    };
  }, [what]);
  return (
    <span class="stone" style={{ "--turn": `${turn}deg`, "--tall": tall(piece) }} aria-hidden="true">
      {!rune || rune === "blank" ? <img key={what} ref={photo} alt="" draggable={false} /> : <canvas key={what} ref={cut} width="1" height="1" />}
      {turnable && <canvas class="quarter" ref={quarter} width="1" height="1" />}
      {turnable && <canvas class="half" ref={half} width="1" height="1" />}
      {here?.what !== what
        ? <b class={reversed ? "late reversed" : "late"}>{rune ? runes[rune] : number}</b>
        : number && <i style={{ aspectRatio: here.shape }} />}
    </span>
  );
}
