import { Slip } from "../slip.tsx";
import { runes } from "./runes.ts";

/** The slips in front of the pouch: Algiz, Raido and Gebo. */
const opening = [
  { glyph: runes.algiz.glyph, cut: 0, turn: 11 },
  { glyph: runes.raido.glyph, cut: 1, turn: -16 },
  { glyph: runes.gebo.glyph, cut: 2, turn: 18 },
];

/** The still life of the first page. The holidays bring a mandarin, and before a draw the slips lie face down. */
export function Still({ season, backs }: { season: boolean; backs?: boolean }) {
  return (
    <div class="still" aria-hidden="true">
      <div class="arrangement">
        <div class="pouch" />
        {opening.map(({ glyph, ...slip }) => <div class="hero-piece"><Slip {...slip} glyph={backs ? undefined : glyph} /></div>)}
      </div>
      <div class="oats" />
      {season && <div class="fruit" />}
    </div>
  );
}
