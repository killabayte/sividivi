import type { ComponentChildren } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { runes, type Rune } from "./runes.ts";
import { face, tall, type Piece } from "./stones.ts";

/**
 * A find on the cloth. Without `rune` it lies face down. It shows itself only whole, a drawn one with its rune. A sign
 * holds its place when it is late: the rune as a letter, or `number` on the back. A numbered one can be touched, and the
 * oval `i` is where: a square would reach over the stones beside it. A small one keeps only as many pixels as it needs:
 * 24 whole carvings side by side would fill the memory of a phone. What is given as `children` lies on the find.
 */
export function Stone({ piece, rune, reversed = false, number, turn = 0, small = false, children }: {
  piece: Piece; rune?: Rune; reversed?: boolean; number?: number; turn?: number; small?: boolean; children?: ComponentChildren;
}) {
  const what = `${piece} ${rune} ${reversed}`;
  const photo = useRef<HTMLImageElement>(null);
  const cut = useRef<HTMLCanvasElement>(null);
  /** What is drawn now, and how wide it is for its height. */
  const [here, setHere] = useState<{ what: string; shape: number }>();
  useLayoutEffect(() => {
    let gone = false;
    face(piece, rune && { rune, reversed }).then((thing) => {
      if (gone) return;
      if (thing instanceof HTMLImageElement) photo.current!.src = thing.src;
      else {
        const canvas = cut.current!, part = small ? Math.min(1, 360 / thing.height) : 1;
        canvas.width = thing.width * part;
        canvas.height = thing.height * part;
        const c = canvas.getContext("2d")!;
        c.imageSmoothingQuality = "high";
        c.drawImage(thing, 0, 0, canvas.width, canvas.height);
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
      {children}
      {here?.what !== what
        ? <b class={reversed ? "late reversed" : "late"}>{rune ? runes[rune] : number}</b>
        : number && <i style={{ aspectRatio: here.shape }} />}
    </span>
  );
}
