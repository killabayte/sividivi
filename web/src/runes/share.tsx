import { useEffect, useState } from "preact/hooks";
import type { Words } from "../language.ts";
import { picture } from "./picture.ts";
import { ids, runes, type Rune, type Text } from "./runes.ts";

/** Phones have a menu for a picture, some computers do not. */
const menu = navigator.canShare?.({ files: [new File([], "rune.jpg", { type: "image/jpeg" })] }) ?? false;

/** 31 December 2026, in the words of the reader and without the short "year" that some languages add. */
const written = (day: string, tag: string) =>
  new Intl.DateTimeFormat(tag === "en" ? "en-GB" : tag, { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(`${day}T12:00`)).replace(/\s\p{L}\.$/u, "");

function keep(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}

/** The picture is ready before the button is: a phone opens its menu only straight after a touch. */
export function Share({ rune, text, day, words, tag, calm }: {
  rune: Rune; text: Text; day: string; words: Words; tag: string;
  /** Nothing moves any more, so the drawing cannot hold up a motion. */
  calm: boolean;
}) {
  // Null when the picture did not come out: then there is nothing to share.
  const [file, setFile] = useState<File | null>();
  useEffect(() => {
    if (!calm) return;
    let gone = false;
    setFile(undefined);
    picture({
      kind: words.day, name: text.name, sign: text.sign, line: text.day, question: text.question,
      glyph: runes[rune].glyph, cut: ids.indexOf(rune), date: written(day, tag),
      address: (location.host + location.pathname).replace(/\/(index\.html)?$/, ""),
    }).then((blob) => new File([blob], `SiviDivi-${rune}.jpg`, { type: blob.type }), () => null).then((made) => gone || setFile(made));
    return () => {
      gone = true;
    };
  }, [calm, rune, text, day, words, tag]);

  if (file === null) return null;
  return (
    <button
      class="primary share"
      disabled={!file}
      onClick={() => {
        if (!menu) return keep(file!);
        navigator.share({ files: [file!] }).catch((error: Error) => error.name === "AbortError" || keep(file!));
      }}
    >
      <svg viewBox="0 0 22 24" aria-hidden="true">
        <path d={menu ? "M11 15V2m-5 5 5-5 5 5M6 10H3v11h16V10h-3" : "M11 2v13m-5-5 5 5 5-5M3 16v5h16v-5"} />
      </svg>
      {menu ? words.share : words.save}
    </button>
  );
}
