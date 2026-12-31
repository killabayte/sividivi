import { $, all, put } from "../dom.ts";
import { isLanguage, languages, order, pick, type Language } from "../language.ts";
import { today as dateToday } from "../runes/draw.ts";
import { load, save } from "../store.ts";
import { after, changes, isYang, lineOf, numberOf, read, type Coin, type Line, type Passage } from "./book.ts";
import { prepare } from "./journey.ts";
import { posed } from "./panda.ts";
import { begin, lines, makeLine, state } from "./ritual.ts";
import * as sound from "./sound.ts";
import { capital, fill, library, names, originals, tie, words, type Texts, type Words } from "./words.ts";

/** The coins of a day, thrown once. What they mean is counted anew every time. */
type Kept = { day: string; thrown: Coin[][] };
const isKept = (value: unknown): value is Kept => {
  const { day, thrown } = Object(value) as Partial<Kept>;
  return typeof day === "string" && Array.isArray(thrown) && thrown.length === 6 && thrown.every((coins) => Array.isArray(coins) && coins.length === 3 && coins.every((coin) => coin === 2 || coin === 3));
};
/** What was thrown today, in this tab or in another one. */
const kept = () => {
  const last = load<Kept | undefined>("changes", undefined, isKept);
  return last?.day === dateToday() ? last.thrown : [];
};
/** The day of the answer, and whether the browser has kept it. */
let day = dateToday(), safe = true;

let language: Language = load("language", pick(navigator.languages), isLanguage), w: Words = words[language];
let texts: Texts[] | undefined, failed = false;
const kind = (line: Line) => (isYang(line) ? w.solid : w.broken) + (changes(line) ? `, ${w.changing}` : "");
const signs = (n: number) => `${n}. ${names[language].hexagrams[n - 1]}`;
const place = ({ hexagram, line }: Passage) => signs(hexagram) + (line >= 1 && line <= 6 ? `, ${fill(w.line, w.ordinals[line - 1]!)}` : "");
/** One sentence about what changes and what is read. */
function difference(cast: Line[]) {
  const moving = w.ordinals.filter((_, i) => changes(cast[i]!));
  return fill(w.changes[moving.length === 6 && numberOf(cast) <= 2 ? 7 : moving.length]!, ...moving.slice(0, 2));
}
const trigrams: Record<string, keyof typeof names.en.trigrams> = { 111: "乾", 110: "兌", 101: "離", 100: "震", "011": "巽", "010": "坎", "001": "艮", "000": "坤" };
const below = (cast: Line[]) => names[language].trigrams[trigrams[cast.slice(0, 3).map((line) => Number(isYang(line))).join("")]!];
const question = (cast: Line[]) => [7, 8].map((last) => names[language].hexagrams[numberOf([...cast.slice(0, 5), last as Line]) - 1]).join(` ${w.or} `) + "?";

/** What stands under the two drawings. */
const caption = () => (failed ? (safe ? w.failed : w.lost) : difference(lines()));
/** Everything the page says at this moment, in the chosen language. */
function say() {
  const cast = lines(), { phase, asked } = state, whole = cast.length === 6;
  put($(".intro p"), ["closing", "closed", "opening"].includes(phase) ? w.lift : w.intro);
  put($("#trigram"), cast.length > 2 ? fill(w.below, below(cast)) : "");
  put($("#hint"), asked ? question(cast) : "");
  $("#throw").setAttribute("aria-label", w.toss + (cast.length && !whole ? `. ${capital(fill(w.line, w.ordinals[cast.length]!))}` : ""));
  $(".panda").setAttribute("aria-label", { watch: w.watching, lean: w.leaning, look: w.looking }[posed()]);
  document.title = `SiviDivi · ${phase === "answer" ? signs(numberOf(cast)) : w.title}`;
  if (!whole) return;
  const second = cast.some(changes) ? signs(numberOf(cast.map(after))) : "";
  for (const name of all(".first")) put(name, signs(numberOf(cast)));
  for (const name of all(".second")) put(name, second);
  for (const text of all(".difference")) put(text, caption());
}

const tell = (text: string) => put($("#spoken"), text);
/** Writes the answer onto its paper. The two drawings and up to two places of the book. */
function write() {
  const cast = lines();
  if (cast.length < 6) return;
  say();
  document.body.classList.toggle("unbroken", !cast.some(changes));
  all(".result .figure").forEach((figure, i) => figure.replaceChildren(...cast.map((line, n) => makeLine(n, line, i === 1))));
  $("details ol").replaceChildren(...state.thrown.map((coins) => {
    const row = document.createElement("li"), line = lineOf(coins);
    row.textContent = `${coins.join(" + ")} = ${line}, ${kind(line)}.`;
    return row;
  }));
  if (!texts) return;
  const passages = read(cast);
  document.body.classList.toggle("two-passages", passages.length > 1);
  $(passages.length > 1 ? "#answer" : ".parable").append($(".method"));
  all("[data-text]").forEach((part, i) => {
    const passage = passages[i];
    part.hidden = !passage;
    if (!passage) return;
    const text = texts![passage.hexagram - 1]![passage.line]!;
    const set = (name: string, value: string) => put(all(`[data-of="${i}"][data-field="${name}"]`)[0]!, tie(value));
    set("title", text.title);
    set("you", text.you);
    set("place", `${w.book}: ${place(passage)}`);
    set("book", text.book);
    set("original", originals[passage.hexagram - 1]![passage.line]!);
    set("then", text.then);
    all(`[data-of="${i}"][data-field="parable"]`)[0]!.replaceChildren(...text.parable.map((paragraph) => Object.assign(document.createElement("p"), { textContent: tie(paragraph) })));
  });
  const now = new Date(`${day}T12:00`), date = $<HTMLTimeElement>(".date"), { tag } = languages[language];
  date.dateTime = day;
  put(date, now.toLocaleDateString(tag === "en" ? "en-GB" : tag, { year: "numeric", month: "2-digit", day: "2-digit" }));
  date.setAttribute("aria-label", now.toLocaleDateString(tag === "en" ? "en-GB" : tag, { dateStyle: "long" }));
  if (state.phase !== "answer") prepare();
}

/** The words change together with the texts, so no page mixes two languages. */
function turn(next: Language) {
  if (next !== language) tell("");
  language = next;
  w = words[language];
  document.documentElement.lang = languages[language].tag;
  for (const node of all("[data-word]")) put(node, w[node.dataset.word as Exclude<keyof Words, "ordinals" | "changes">]);
  for (const [selector, word] of [["#music", w.music], ["#lang", w.language], ["#ritual", w.ritual], [".breakfast", w.eating]] as const) $(selector).setAttribute("aria-label", word);
  for (const place of all(".others")) place.setAttribute("aria-label", w.others);
  picker.value = language;
  write();
  say();
}
/** Without a text there is no page to open, only the drawing. */
let come: () => void;
const written = new Promise<void>((resolve) => (come = resolve));
let asked = 0;
async function speak(next: Language, chosen = false) {
  const mine = ++asked, coming = library[next]().then((book) => book.texts, () => undefined);
  // The first words don't wait: the coins can be thrown before the book has come.
  if (!texts) {
    failed = false;
    turn(next);
  }
  const book = await coming;
  if (mine !== asked) return;
  if (texts && !book) return void (picker.value = language);
  failed = !book;
  texts = book;
  turn(next);
  if (book) {
    if (chosen) save("language", next);
    come();
  } else if (state.phase === "opening" || state.phase === "answer") tell(caption());
}
const picker = $<HTMLSelectElement>("#lang");
picker.append(...order.map((id) => Object.assign(new Option(languages[id].name, id), { lang: languages[id].tag })));
picker.onchange = () => {
  if (isLanguage(picker.value)) speak(picker.value, true);
};

$("#about").onclick = () => $<HTMLDialogElement>("#story").showModal();
function showMusic() {
  $("#mute").style.opacity = sound.isOn() ? "0" : "1";
  for (const option of all<HTMLInputElement>('[name="music"]')) option.checked = (option.value === "water") === sound.isOn();
}
$("#tunes").onchange = (event) => {
  sound.choose((event.target as HTMLInputElement).value === "water");
  showMusic();
};

/** Another tab has thrown the coins of this day. */
const elsewhere = () => {
  const theirs = kept();
  return theirs.length > 0 && JSON.stringify(theirs) !== JSON.stringify(state.thrown);
};
/** A new day brings a new question. An answer stays while somebody is reading it, and what was begun before midnight can be finished. */
const look = () => {
  if (!document.hidden && ((state.phase === "answer" && dateToday() !== day) || elsewhere())) location.reload();
};
document.addEventListener("visibilitychange", look);
addEventListener("pageshow", look);
addEventListener("storage", () => {
  sound.recall();
  showMusic();
  if (elsewhere()) location.reload();
});

begin(kept(), {
  say,
  landed(index) {
    const cast = lines(), line = cast[index]!;
    let text = `${capital(fill(w.lineBelow, w.ordinals[index]!, kind(line)))} ${state.thrown[index]!.join(" + ")} = ${line}.`;
    if (index === 2) text += ` ${fill(w.below, below(cast))}.`;
    if (index === 4) text += ` ${question(cast)}`;
    tell(text);
    if (index < 5) return;
    // One answer a day: the first one stays. The day is that of the last throw, also when midnight came in between.
    if (elsewhere()) return location.reload();
    day = dateToday();
    safe = save("changes", { day, thrown: state.thrown } satisfies Kept);
    write();
  },
  folded: () => tell(w.folded),
  opened: () => tell([...all(".captions .name").map((name) => name.textContent), caption()].filter(Boolean).join(". ")),
  written: () => written,
});
speak(language);
showMusic();
document.fonts.ready.then(() => state.phase !== "answer" && prepare());
