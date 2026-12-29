import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Words } from "../language.ts";
import { load, save } from "../store.ts";
import { Cloth, seats, tilt, useArrival, type Drawn } from "./cloth.tsx";
import { cast } from "./draw.ts";
import { Origin } from "./origin.tsx";
import { year as draw } from "./picture.ts";
import { canReverse, closings, isRune, type Rune, type Side, type Text } from "./runes.ts";
import { address, Share, usePicture } from "./share.tsx";
import { Still } from "./still.tsx";
import { Stone } from "./stone.tsx";
import { isPiece, pieces, usual, type Piece } from "./stones.ts";

const most = 12;
const longest = 16;

type Guest = Drawn & { name: string };
/** `done` when the company has asked for its picture. */
type Table = { year: number; people: Guest[]; done: boolean };
type Saved = Omit<Table, "people"> & { people: { name: string; rune: Rune; reversed?: unknown; piece?: unknown }[] };
const isTable = (value: unknown): value is Saved => {
  const { year, people, done } = (value ?? {}) as Partial<Saved>;
  return (
    typeof year === "number" && typeof done === "boolean" && Array.isArray(people) && people.length <= most &&
    people.every((guest) => isRune(guest?.rune) && typeof guest.name === "string" && guest.name.trim() && guest.name.length <= longest) &&
    new Set(people.map(({ rune }) => rune)).size === people.length
  );
};
/** Whoever has no find of their own gets a free one: a table that was kept before the runes lay on finds has none. */
function seated(people: Saved["people"]): Guest[] {
  const own = people.map(({ piece }, i) => isPiece(piece) && people.findIndex((guest) => guest.piece === piece) === i ? piece : undefined);
  return people.map(({ name, rune, reversed }, i) => {
    own[i] ??= [usual(rune), ...pieces].find((piece) => !own.includes(piece))!;
    return { name, rune, reversed: reversed === true && canReverse(rune), piece: own[i] };
  });
}

type Saying = { year: number; words: Words; tag: string; texts: Record<Rune, Text> };

/** The phone goes round, and everybody draws a rune of the year. Midnight changes nothing here. */
export function Year({ year, words, tag, texts }: Saying) {
  const empty: Table = { year, people: [], done: false };
  /** The table as every tab knows it. That of another year is over. */
  const recall = (): Table => {
    const kept = load<Saved>("runes.year", empty, isTable);
    return kept.year === year ? { ...kept, people: seated(kept.people) } : empty;
  };
  const [table, setTable] = useState(() => {
    // Before any name is on the page. A space is in every file of a font, so all the alphabets come at once, and the
    // host cannot tell anything about a name.
    for (const face of ['1em "Source Serif 4 Variable"', '1em "Golos Text Variable"']) document.fonts.load(face, " ").catch(() => {});
    return recall();
  });
  // While a stone turns, nothing changes on the cloth.
  const turning = useRef(false);
  // The guest whose turn it is: first without a name, then with one and all the runes in a new order.
  const [guest, setGuest] = useState<{ name: string; bag: Side[] } | "next">();
  const [from, setFrom] = useState<DOMRect | null>();
  const { people } = table;
  /** The rune that was drawn here. Its guest reads it, also when somebody has drawn in another tab since. */
  const [own, setOwn] = useState<Rune>();
  const last = people.find(({ rune }) => rune === own) ?? people.at(-1);
  const step = guest === "next" || (!guest && !last) ? "name" : guest ? "draw" : table.done ? "end" : "person";

  /** The table as it is now. A rune that was drawn here ends with its table. */
  const adopt = (now: Table) => {
    setOwn((rune) => (!now.done && now.people.some((guest) => guest.rune === rune) ? rune : undefined));
    setTable(now);
  };
  /** What another tab has done. Whoever finds the table full is not a guest any more, also after it was cleared. */
  const meet = (now: Table) => {
    if (now.people.length === most) setGuest(undefined);
    adopt(now);
  };
  useEffect(() => {
    const follow = () => turning.current || meet(recall());
    addEventListener("storage", follow);
    return () => removeEventListener("storage", follow);
  }, []);
  const before = useRef(step);
  useLayoutEffect(() => {
    if (before.current === step) return;
    before.current = step;
    scrollTo(0, 0);
    document.querySelector<HTMLElement>("main h1")!.focus({ preventScroll: true });
  }, [step]);

  const keep = (next: Table) => {
    save("runes.year", next);
    adopt(next);
  };
  const next = () => {
    setOwn(undefined);
    setGuest("next");
  };
  const finish = () => {
    setOwn(undefined);
    setGuest(undefined);
    keep({ ...recall(), done: true });
  };
  /** The name of a rune, and its side when it lies upside down. */
  const called = ({ rune, reversed }: Side) => texts[rune].name + (reversed ? `, ${words.reversed}` : "");
  const fill = (text: string) => text.replace("{year}", String(year));

  const free = (thing: Rune | Piece, { people }: Table) =>
    people.length < most && !people.some(({ rune, piece }) => rune === thing || piece === thing);

  if (guest && guest !== "next")
    return (
      <Cloth
        key={people.length}
        spread
        bag={guest.bag.filter(({ rune }) => free(rune, table))}
        stones={pieces.filter((piece) => free(piece, table))}
        title={<><span class="whose">{guest.name}</span> {words.touch}</>}
        label={words.runeLabel}
        onTouch={(drawn) => {
          // Another tab may have taken one of them just now. Then the stones that are left fall anew.
          const now = recall();
          if (!free(drawn.rune, now) || !free(drawn.piece, now)) {
            meet(now);
            return false;
          }
          save("runes.year", { ...now, people: [...now.people, { name: guest.name, ...drawn }], done: false });
          setOwn(drawn.rune);
          return (turning.current = true);
        }}
        onTurned={(place) => {
          setFrom(place);
          turning.current = false;
          adopt(recall());
          setGuest(undefined);
        }}
      >
        <Claimed {...{ people, texts, called }} />
      </Cloth>
    );

  if (step === "name")
    return (
      <main class="table season enrol">
        <Still season backs />
        <section class="welcome">
          <h1 tabIndex={-1}>{words.table}</h1>
          <p>{fill(words.round)}</p>
          <form
            class="choices"
            autocomplete="off"
            onSubmit={(event) => {
              event.preventDefault();
              const name = new FormData(event.currentTarget).get("guest")!.toString().trim();
              if (name) setGuest({ name, bag: cast() });
            }}
          >
            <label for="guest">{words.guest}</label>
            <input id="guest" name="guest" type="text" maxLength={longest} required pattern=".*\S.*" autocapitalize="words" enterkeyhint="next" spellcheck={false} />
            <button class="primary">{words.touch}</button>
            {last ? <button type="button" class="quiet" onClick={finish}>{words.finish}</button> : <a class="quiet" href="#/">{words.day}</a>}
          </form>
        </section>
      </main>
    );

  if (step === "person")
    return (
      <Person key={last!.rune} guest={last!} kind={fill(words.yearRune) + (last!.reversed ? `, ${words.reversed}` : "")} text={texts[last!.rune]} words={words} from={from}>
        {people.length < most && <button class="primary" onClick={next}>{words.next}</button>}
        <button class={people.length < most ? "secondary" : "primary"} onClick={finish}>{words.finish}</button>
      </Person>
    );

  return (
    <End
      title={fill(words.yearTitle)}
      {...{ year, people, words, tag, texts, called }}
      onNext={next}
      onClear={() => {
        setFrom(undefined);
        keep(empty);
      }}
    />
  );
}

/** Everybody with a stone. `named` puts the name of the rune below the name of the person. */
function Claimed({ people, texts, called, named }: { people: Guest[]; texts: Record<Rune, Text>; called: (side: Side) => string; named?: boolean }) {
  if (!people.length) return null;
  const places = seats(people.length, 5);
  return (
    <div class={people.length > 4 ? "claimed crowded" : "claimed"}>
      {people.map(({ name, ...drawn }, i) => (
        <figure aria-label={`${name}: ${called(drawn)}`} style={people.length > 4 ? { "--place": places[i]!.width } : undefined}>
          <Stone {...drawn} turn={[-7, 5, -2, 8][i % 4]!} />
          <figcaption>{name}{named && <span class="sign">{texts[drawn.rune].name}</span>}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function Person({ guest, kind, text, words, from, children }: {
  guest: Guest; kind: string; text: Text; words: Words; from?: DOMRect | null; children: preact.ComponentChildren;
}) {
  const { heading, specimen, fresh } = useArrival(from);
  return (
    <main class={fresh ? "reading person fresh" : "reading person"}>
      <div class="reading-head">
        <p class="kind" id="kind">{kind}</p>
        <h1 ref={heading} tabIndex={-1} aria-describedby="kind rune">{guest.name}</h1>
        <div class="portrait">
          <span class="fruit" />
          <div class="specimen" ref={specimen}><Stone piece={guest.piece} rune={guest.rune} reversed={guest.reversed} turn={tilt} /></div>
          <span class="oats" />
        </div>
        <h2 id="rune">{text.name}</h2>
        <p class="sign">{text.sign}</p>
      </div>
      <article>
        <p>{text.legend}</p>
        <p class="closing">{closings(text, guest.reversed).ahead}</p>
        <Origin text={text} words={words} />
      </article>
      <div class="actions pair">{children}</div>
    </main>
  );
}

function End({ title, year, people, words, tag, texts, called, onNext, onClear }: Saying & {
  title: string; called: (side: Side) => string; people: Guest[]; onNext: () => void; onClear: () => void;
}) {
  const picture = usePicture(`SiviDivi-${year}.jpg`, JSON.stringify([people, tag]), () =>
    draw({ title, address, people: people.map((guest) => ({ ...guest, essence: texts[guest.rune].name })) }));
  const { file } = picture;
  const [shown, setShown] = useState<{ file: File; place: string }>();
  useEffect(() => {
    if (!file) return;
    const place = URL.createObjectURL(file);
    setShown({ file, place });
    return () => URL.revokeObjectURL(place);
  }, [file]);
  // One careless touch must not take the runes of twelve people, and a second one in the same place cancels.
  const [sure, setSure] = useState<boolean>();
  const foot = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (sure !== undefined) foot.current!.querySelector("button")!.focus();
  }, [sure]);
  return (
    <main class="reading end">
      <h1 class="unseen" tabIndex={-1}>{title}</h1>
      {file === null
        ? <Claimed named {...{ people, texts, called }} />
        : (
          <div class="print">
            {shown && shown.file === file
              ? <img src={shown.place} alt={people.map((guest) => `${guest.name}: ${called(guest)}`).join("; ")} />
              : <div class="late"><Claimed named {...{ people, texts, called }} /></div>}
          </div>
        )}
      <div class="actions">
        <Share picture={picture} words={words}>
          {people.length < most && <button class="secondary" onClick={onNext}>{words.next}</button>}
        </Share>
        {sure ? (
          <div class="foot" ref={foot} role="group" aria-label={words.clear} onKeyDown={(event) => event.key === "Escape" && setSure(false)}>
            <button class="quiet" onClick={() => setSure(false)}>{words.cancel}</button>
            <button class="quiet" onClick={onClear}>{words.sure}</button>
          </div>
        ) : (
          <div class="foot" ref={foot}>
            <button class="quiet" onClick={() => setSure(true)}>{words.clear}</button>
            <a class="quiet" href="#/">{words.day}</a>
          </div>
        )}
      </div>
    </main>
  );
}
