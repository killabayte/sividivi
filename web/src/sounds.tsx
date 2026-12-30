import { useEffect, useState } from "preact/hooks";
import type { Words } from "./language.ts";
import { choose, chosen, follow, tunes } from "./sound.ts";

/** The button in the header and the small panel it opens, for the music. The stones are always heard. */
export function Sounds({ words }: { words: Words }) {
  const [music, show] = useState(chosen);
  const change = (tune: Parameters<typeof choose>[0]) => {
    choose(tune);
    show(chosen());
  };
  useEffect(() => {
    const other = () => {
      follow();
      show(chosen());
    };
    addEventListener("storage", other);
    return () => removeEventListener("storage", other);
  }, []);
  return (
    <>
      <button class="sound" popovertarget="sounds" aria-label={words.music}>
        <svg class="icon" viewBox="0 0 32 32" aria-hidden="true">
          <path d={`M12 23V9l13-3v14M12 23a3.500 3 0 1 1-7 0 3.500 3 0 0 1 7 0ZM25 20a3.500 3 0 1 1-7 0 3.500 3 0 0 1 7 0Z${music !== "none" ? "" : "M5 5l22 22"}`} />
        </svg>
      </button>
      <div class="sounds" id="sounds" popover="auto">
        <fieldset>
          <legend>{words.music}</legend>
          {tunes.map((tune) => (
            <label><input type="radio" name="music" checked={tune === music} onChange={() => change(tune)} />{words[tune]}</label>
          ))}
        </fieldset>
      </div>
    </>
  );
}
