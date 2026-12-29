import { Stone } from "./stone.tsx";

/** The finds in front of the pouch. */
const opening = [
  { rune: "algiz", piece: "driftwood", turn: 11 },
  { rune: "raido", piece: "granite", turn: -9 },
  { rune: "ansuz", piece: "quartz", turn: 8 },
] as const;

/** The still life of the first page. The holidays bring a mandarin, and before a draw the finds lie face down. */
export function Still({ season, backs }: { season: boolean; backs?: boolean }) {
  return (
    <div class="still" aria-hidden="true">
      <div class="arrangement">
        <div class="pouch" />
        {opening.map(({ rune, ...find }) => <div class="hero-piece"><Stone {...find} rune={backs ? undefined : rune} /></div>)}
      </div>
      <div class="oats" />
      {season && <div class="fruit" />}
    </div>
  );
}
