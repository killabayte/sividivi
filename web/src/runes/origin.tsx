import type { Words } from "../language.ts";

/** For the curious: what the name of a rune meant, and whose legend it is. */
export const Origin = ({ origin, source, words }: { origin: string; source: string; words: Words }) => (
  <details>
    <summary>{words.origin}</summary>
    <p>{origin}</p>
    <p class="source">{source || words.ours}</p>
  </details>
);
