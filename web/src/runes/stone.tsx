import { useLayoutEffect, useRef } from "preact/hooks";
import type { Rune } from "./runes.ts";
import { face, find, tall, type Piece } from "./stones.ts";

/** A find on the cloth. Without `rune` it lies face down. */
export function Stone({ piece, rune, turn = 0 }: { piece: Piece; rune?: Rune; turn?: number }) {
  const cut = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    if (!cut.current || !rune) return;
    let gone = false;
    face(piece, rune).then((carved) => {
      const canvas = cut.current;
      if (gone || !canvas) return;
      canvas.width = carved.width;
      canvas.height = carved.height;
      canvas.getContext("2d")!.drawImage(carved, 0, 0);
    }, () => {});
    return () => {
      gone = true;
    };
  }, [piece, rune]);
  return (
    <span class="stone" style={{ "--turn": `${turn}deg`, "--tall": tall(piece) }} aria-hidden="true">
      <img src={find(piece, rune)} alt="" draggable={false} />
      {rune && rune !== "blank" && <canvas ref={cut} width="1" height="1" />}
    </span>
  );
}
