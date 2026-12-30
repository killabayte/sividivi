import { useEffect, useState } from "preact/hooks";
import type { Words } from "./language.ts";
import { choose, chosen, follow, tunes } from "./sound.ts";

/** The button in the header and the small panel it opens: the music and, on its own, the sound of the stones. */
export function Sounds({ words }: { words: Words }) {
  const [{ music, stones }, show] = useState(chosen);
  const change = (next: Parameters<typeof choose>[0]) => {
    choose(next);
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
      <button class="sound" popovertarget="sounds" aria-label={words.sound}>
        <svg class="icon" viewBox="0 0 32 32" aria-hidden="true">
          <path d={`M5 12v8h5l7 6V6l-7 6Z${music !== "none" || stones ? "M21 12q3 4 0 8M25 8.500q6 7.500 0 15" : "M22 13l6 6M28 13l-6 6"}`} />
        </svg>
      </button>
      <div class="sounds" id="sounds" popover="auto">
        <fieldset>
          <legend>{words.music}</legend>
          {tunes.map((tune) => (
            <label><input type="radio" name="music" checked={tune === music} onChange={() => change({ music: tune })} />{words[tune]}</label>
          ))}
        </fieldset>
        <label><input type="checkbox" checked={stones} onChange={(event) => change({ stones: event.currentTarget.checked })} />{words.stones}</label>
      </div>
    </>
  );
}
