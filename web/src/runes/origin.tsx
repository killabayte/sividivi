import type { Words } from "../language.ts";
import type { Text } from "./runes.ts";

/** For the curious: what the name of a rune meant, and whose legend it is. */
export const Origin = ({ text, words }: { text: Text; words: Words }) => (
  <details>
    <summary>{words.origin}</summary>
    <p>{text.origin}</p>
    <p class="source">{text.source || words.ours}</p>
  </details>
);
