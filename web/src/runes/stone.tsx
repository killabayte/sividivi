import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { runes, type Rune } from "./runes.ts";
import { face, tall, type Piece } from "./stones.ts";

/**
 * A find on the cloth. Without `rune` it lies face down. It shows itself only whole, a drawn one with its rune. A sign
 * holds its place when it is late: the rune as a letter, or `number` on the back.
 */
export function Stone({ piece, rune, number, turn = 0 }: { piece: Piece; rune?: Rune; number?: number; turn?: number }) {
  const what = `${piece} ${rune}`;
  const photo = useRef<HTMLImageElement>(null);
  const cut = useRef<HTMLCanvasElement>(null);
  const [here, setHere] = useState<string>();
  useLayoutEffect(() => {
    let gone = false;
    face(piece, rune).then((thing) => {
      if (gone) return;
      if (thing instanceof HTMLImageElement) photo.current!.src = thing.src;
      else {
        const canvas = cut.current!;
        canvas.width = thing.width;
        canvas.height = thing.height;
        canvas.getContext("2d")!.drawImage(thing, 0, 0);
      }
      setHere(what);
    }).catch(() => {});
    return () => {
      gone = true;
    };
  }, [what]);
  return (
    <span class="stone" style={{ "--turn": `${turn}deg`, "--tall": tall(piece) }} aria-hidden="true">
      {!rune || rune === "blank" ? <img key={what} ref={photo} alt="" draggable={false} /> : <canvas key={what} ref={cut} width="1" height="1" />}
      {here !== what && <b class="late">{rune ? runes[rune] : number}</b>}
    </span>
  );
}
