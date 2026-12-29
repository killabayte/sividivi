import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Words } from "../language.ts";

const sample = new File([], "rune.jpg", { type: "image/jpeg" });
/** Phones have a menu for a picture, some computers do not. */
const hasMenu = (file: File) => "share" in navigator && Boolean(navigator.canShare?.({ files: [file] }));

/** The address of the site, as it is written on a picture. */
export const address = (location.host + location.pathname).replace(/\/(index\.html)?$/, "");

function keep(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

type Picture = { file: File | null | undefined; again: () => void };

/**
 * Draws a picture anew whenever `what`, a short name of everything on it, changes. Without `what` it waits.
 * `file` is undefined until this very picture is there, and null when it did not come out or took too long.
 */
export function usePicture(name: string, what: string | undefined, draw: () => Promise<Blob>): Picture {
  const [attempt, setAttempt] = useState(0);
  const [made, setMade] = useState<{ id: string; file: File | null }>();
  const id = what && `${what} ${attempt}`;
  useEffect(() => {
    if (!id) return;
    let gone = false;
    const late = new Promise<never>((_, refuse) => setTimeout(refuse, 15_000));
    Promise.race([draw(), late]).then((blob) => new File([blob], name, { type: blob.type })).catch(() => null).then((file) => gone || setMade({ id, file }));
    return () => {
      gone = true;
    };
  }, [id]);
  return { file: made && made.id === id ? made.file : undefined, again: () => setAttempt(attempt + 1) };
}

/** The picture is ready before its button is: a phone opens the menu only straight after a touch. Other buttons are children. */
export function Share({ picture: { file, again }, words, children }: { picture: Picture; words: Words; children?: ComponentChildren }) {
  const [refused, setRefused] = useState(false);
  const open = useRef(false);
  const menu = !refused && hasMenu(file ?? sample);
  const send = (picture: File) => {
    if (open.current) return;
    open.current = true;
    navigator.share({ files: [picture] })
      // A closed menu is an answer too.
      .catch((error: Error) => error.name === "AbortError" || setRefused(true))
      .finally(() => (open.current = false));
  };
  return (
    <>
      <div class="pair">
        {file === null ? (
          <button class="primary" onClick={again}>{words.retry}</button>
        ) : (
          <button class="primary share" disabled={!file} onClick={() => (menu ? send : keep)(file!)}>
            <svg viewBox="0 0 22 24" aria-hidden="true">
              <path d={menu ? "M11 15V2m-5 5 5-5 5 5M6 10H3v11h16V10h-3" : "M11 2v13m-5-5 5 5 5-5M3 16v5h16v-5"} />
            </svg>
            {menu ? words.share : words.save}
          </button>
        )}
        {children}
      </div>
      <p class="trouble" role="status">{file === null ? words.unmade : refused ? words.refused : ""}</p>
    </>
  );
}
