import { Candle } from "./candle.tsx";
import { Stone } from "./stone.tsx";

/** The finds in front of the pouch. */
const opening = [
  { rune: "algiz", piece: "driftwood", turn: 11 },
  { rune: "raido", piece: "granite", turn: -9 },
  { rune: "ansuz", piece: "quartz", turn: 8 },
] as const;

/** The still life of the first page. */
export function Still({ day }: { day: string }) {
  return (
    <div class="still" aria-hidden="true">
      <div class="arrangement">
        <div class="pouch" />
        {opening.map((find) => <div class="hero-piece"><Stone {...find} /></div>)}
      </div>
      <div class="oats" />
      <Candle day={day} />
    </div>
  );
}
