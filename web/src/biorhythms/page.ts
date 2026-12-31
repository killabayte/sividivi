import { isLanguage, languages, order, pick, type Language } from "../language.ts";
import { silence, wake } from "../output.ts";
import { today as dateToday } from "../runes/draw.ts";
import { forget, load, save } from "../store.ts";
import { read as advise } from "./advice.ts";
import { $, all, clamp, path, put } from "../dom.ts";
import * as music from "./music.ts";
import { calm, finish, open } from "./opening.ts";
import { chart, ink, layout, road, sheet, size } from "./paper.ts";
import { charge, dateOf, height, latest, level, mood, names, numberOf, total, trend, turn, waves, type Wave } from "./waves.ts";
import { advice, words, type Words } from "./words.ts";

const now = () => numberOf(dateToday())!;
let today = now(), chosen = today, born: number | undefined;

let language: Language = load("language", pick(navigator.languages), isLanguage);
let w: Words, dates: Intl.DateTimeFormat, short: Intl.DateTimeFormat, numbers: Intl.NumberFormat, plural: Intl.PluralRules;
const day = (n: number) => dates.format(n * 864e5).replace(/\s+[гр]\.$/, "");
const percent = (n: number) => n + (language === "en" ? "%" : " %");
const counted = (n: number, one: string, few: string, many: string) => ({ one, few } as Record<string, string>)[plural.select(n)] ?? many;

function speak(chosenLanguage: Language) {
  finish();
  language = chosenLanguage;
  w = words[language];
  const { tag } = languages[language];
  document.documentElement.lang = tag;
  document.title = `SiviDivi · ${w.title}`;
  for (const place of all("[data-word]")) place.textContent = w[place.dataset.word as Exclude<keyof Words, "moods">];
  for (const place of all(".others")) place.setAttribute("aria-label", w.others);
  for (const [id, word] of Object.entries({ prev: w.prev, next: w.next, music: w.music, lang: w.language })) $("#" + id).setAttribute("aria-label", word);
  // The browser shows its own order of day, month and year in the field, and an empty field shows ours.
  const pattern = { day: w.formatDay, month: w.formatMonth, year: w.formatYear } as Record<string, string>;
  $("#format").textContent = new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "2-digit", year: "numeric" })
    .formatToParts().filter(({ type }) => type in pattern).map(({ type }) => pattern[type]).join(" / ");
  const locale = tag === "en" ? "en-GB" : tag;
  dates = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" });
  numbers = new Intl.NumberFormat(tag);
  plural = new Intl.PluralRules(tag);
  if (mistake) complain(mistake);
  read();
}
$<HTMLSelectElement>("#lang").append(...order.map((id) => Object.assign(new Option(languages[id].name, id, false, id === language), { lang: languages[id].tag })));
$("#lang").onchange = (event) => {
  const { value } = event.target as HTMLSelectElement;
  if (!isLanguage(value)) return;
  save("language", value);
  speak(value);
};

// The companion shows how much charge the visitor has.
const pictures = import.meta.glob<string>("./art/figures/*.webp", { eager: true, query: "?url", import: "default" });
const figures = ["robot", "human", "cat"] as const;
type Figure = (typeof figures)[number];
let figure = load<Figure>("figure", "cat", (value): value is Figure => figures.some((name) => name === value));
const picture = (name: Figure, state: number) => pictures[`./art/figures/${name}-${state}.webp`]!;
/** All six states at once: the host can't tell which one is shown, and none is late when the paper moves. */
const gather = () => [0, 1, 2, 3, 4, 5].forEach((state) => (new Image().src = picture(figure, state)));
const walker = $("#walker"), pose = $("#pose"), choice = $("#figures"), picker = $<HTMLDialogElement>("#picker");
let worn = "", still: ReturnType<typeof setTimeout> | undefined;
function dress(state: number) {
  const next = picture(figure, state);
  if (worn === next) return;
  worn = next;
  const last = $("#pose .on"), other = $<HTMLImageElement>("#pose img:not(.on)");
  pose.classList.toggle("play", !!last && !calm.matches);
  other.src = next;
  walker.dataset.mood = String(state);
  last?.classList.remove("on");
  other.classList.add("on");
}
/** They always stand here awake, so the pictures asked for say nothing about the day. */
function showFigures() {
  for (const option of all<HTMLInputElement>("#figures input")) {
    option.checked = option.value === figure;
    (option.nextElementSibling as HTMLImageElement).src = picture(option.value as Figure, 3);
  }
}
choice.onchange = (event) => {
  figure = (event.target as HTMLInputElement).value as Figure;
  save("figure", figure);
  gather();
  if (born !== undefined) dress(mood(total(chosen - born)));
};
$("#change").onclick = () => {
  showFigures();
  picker.prepend(choice);
  picker.showModal();
};
picker.onclose = () => $(".primary").before(choice);
function walk(backwards: boolean) {
  $("#face").style.transform = backwards ? "scaleX(-1)" : "";
  walker.classList.add("walking");
  clearTimeout(still);
  still = setTimeout(() => walker.classList.remove("walking"), 180);
}

const rows = all("#reading dd").map((row) => ({
  amount: row.querySelector("b span")!, arrow: row.querySelector("path")!, state: row.children[1]!, advice: row.lastElementChild!, box: row.parentElement!,
}));
const boxes = all(".box"), sums = all("#work p"), age = $("#age"), fold = $("#fold"), work = $("#work");
let settled: ReturnType<typeof setTimeout> | undefined;
/** Everything the page says about the chosen day. */
function read() {
  if (born === undefined) return;
  const days = chosen - born, here = chosen === today, way = trend(days), all = total(days), state = mood(all), said = advise(advice[language], days, chosen, short);
  const values = names.map((wave) => charge(wave, days)), sum = values.reduce((a, b) => a + b), equals = sum % 3 ? "≈" : "=";
  const first = percent(all) + (way ? `, ${way > 0 ? w.up : w.down}` : ""), spoken = `${day(chosen)}. ${w.charge} ${first}. ${w.moods[state]}`;
  put($("#date"), (here ? `${w.today} · ` : "") + day(chosen));
  $<HTMLTimeElement>("#date").dateTime = dateOf(chosen);
  names.forEach((wave: Wave, i) => {
    const row = rows[i]!, value = values[i]!, next = turn(wave, days), rising = next.to === "top", word = { low: w.low, mid: w.mid, high: w.high }[level(value)];
    put(row.amount, percent(value));
    path(row.arrow, rising ? "M2 14 14 2M4 2h10v10" : "M2 2l12 12M4 14h10V4");
    put(row.state, `${word}, ${next.days ? `${rising ? w.toTop : w.toBottom} ${next.days} ${counted(next.days, w.oneDay, w.fewDays, w.manyDays)}` : rising ? w.atTop : w.atBottom}`);
    put(row.advice, said[wave]);
    // The strongest comes first.
    row.box.style.order = String(values.filter((other, k) => other > value || (other === value && k < i)).length);
    put(boxes[i]!.querySelector("b span")!, String(value));
    put(boxes[i]!.querySelector("em")!, rising ? "↗" : "↘");
    const exact = Math.abs(50 + 50 * height(wave, days) - value) < 1e-9;
    put(sums[i]!, `50 + 50 · sin(2π · ${String(days).replace(/\B(?=(\d{3})+$)/g, "\u202f")} : ${waves[wave]}) ${exact ? "=" : "≈"} ${value}`);
  });
  put($("#equals"), equals);
  put($(".answer em"), ["↘", "→", "↗"][way + 1]!);
  put($(".answer b"), `${all}%`);
  boxes[3]!.classList.toggle("full", all === 100);
  put($("#sum"), `(${values.join(" + ")}) : 3 ${equals} ${percent(all)}`);
  put($("#first"), first);
  put($("#title"), said.title);
  put($("#advice"), said.text);
  put($("#deed"), said.deed);
  const [verb, number, unit] = age.children;
  put(verb!, `${here ? w.are : chosen < today ? w.were : w.willBe} `);
  put(number!, numbers.format(days));
  put(unit!, ` ${counted(days, w.ageOne, w.ageFew, w.ageMany)}.`);
  dress(state);
  // The music waits until the paper rests.
  clearTimeout(settled);
  settled = setTimeout(() => music.follow(all), 350);
  $<HTMLButtonElement>("#prev").disabled = chosen === born;
  $<HTMLButtonElement>("#next").disabled = chosen === latest;
  $("#back").hidden = here;
  $("#hint").hidden = dragged || !here;
  // Whoever moves the slider hears its value, the others are told.
  put($("#spoken"), document.activeElement === sheet ? "" : spoken);
  sheet.setAttribute("aria-label", w.keys);
  sheet.setAttribute("aria-valuenow", String(days));
  sheet.setAttribute("aria-valuetext", spoken);
}
fold.onclick = () => {
  work.hidden = !work.hidden;
  fold.setAttribute("aria-expanded", String(!work.hidden));
};

function select(next: number) {
  if (born === undefined) return;
  next = clamp(next, born, latest);
  if (next !== chosen) walk(next < chosen);
  chosen = next;
  ink(chosen - born);
  read();
}
$("#prev").onclick = () => select(chosen - 1);
$("#next").onclick = () => select(chosen + 1);
$("#back").onclick = () => {
  select(today);
  sheet.focus({ preventScroll: true });
};
sheet.onkeydown = (event) => {
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 7, PageDown: -7 };
  const next = event.key === "Home" ? born : event.key === "End" ? today : event.key in steps ? chosen + steps[event.key]! : undefined;
  if (born === undefined || next === undefined) return;
  event.preventDefault();
  wake();
  select(next);
};

// The paper follows the finger.
const plotter = $(".plotter");
let dragged = load("dragged", false, (value) => typeof value === "boolean"), frame = 0;
let pull: { id: number; from: number; to: number; day: number; at: number } | undefined;
plotter.onpointerdown = (event) => {
  if (born === undefined || !event.isPrimary || event.button !== 0 || (event.target as Element).closest("button")) return;
  sheet.focus({ preventScroll: true });
  plotter.setPointerCapture(event.pointerId);
  pull = { id: event.pointerId, from: event.clientX, to: event.clientX, day: chosen, at: chosen };
};
function follow() {
  frame = 0;
  if (!pull || born === undefined) return;
  const at = clamp(pull.day + (pull.from - pull.to) / size.step, born, latest);
  if (at !== pull.at) walk(at < pull.at);
  pull.at = at;
  if (!dragged && Math.abs(pull.to - pull.from) > 3) save("dragged", (dragged = true));
  ink(at - born);
  if (Math.round(at) === chosen) return;
  chosen = Math.round(at);
  read();
}
/** A finger that pulls makes no click. */
plotter.onpointerup = wake;
plotter.onpointermove = (event) => {
  if (pull?.id !== event.pointerId) return;
  pull.to = event.clientX;
  // Several moves can come between two frames.
  frame ||= requestAnimationFrame(follow);
};
/** The day under the pointer stays. What moves the paper otherwise, a new size or a new day, ends the pull. */
function letGo() {
  if (!pull) return;
  cancelAnimationFrame(frame);
  frame = 0;
  pull = undefined;
  walker.classList.remove("walking");
  if (born !== undefined) ink(chosen - born);
}
plotter.onlostpointercapture = () => {
  if (frame) follow();
  letGo();
};

const start = $<HTMLFormElement>("#start"), field = $<HTMLInputElement>("#born");
const second = [$("#reading"), $("#forget"), $("#guide"), $(".day"), $("#feed")];
let mistake: "incomplete" | "future" | undefined;
function complain(about?: typeof mistake) {
  mistake = about;
  $("#error").textContent = about ? w[about] : "";
  field.classList.toggle("empty", !field.value && !field.validity.badInput);
  if (about) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}
field.oninput = () => complain();
const isPast = (n: number | undefined) => n !== undefined && n <= today;
function begin(date: number) {
  born = date;
  chosen = today;
  document.body.classList.add("has-date");
  start.hidden = true;
  for (const part of second) part.hidden = false;
  sheet.tabIndex = 0;
  sheet.role = "slider";
  sheet.setAttribute("aria-valuemin", "0");
  sheet.setAttribute("aria-valuemax", String(latest - born));
  gather();
  layout(born, today, chosen - born);
  read();
  // The machine runs through the whole life once a day.
  if (load("plotted", "", (value) => typeof value === "string") === dateOf(today)) return;
  save("plotted", dateOf(today));
  open(today - born, (n) => day(date + n), () => born !== undefined && ink(chosen - born));
}
start.onsubmit = (event) => {
  event.preventDefault();
  const date = numberOf(field.value);
  if (!isPast(date)) {
    complain(date === undefined ? "incomplete" : "future");
    field.focus();
    return;
  }
  save("birth", field.value);
  begin(date!);
  scrollTo(0, 0);
  sheet.focus({ preventScroll: true });
};
/** A new page keeps nothing of the old one: no date in some hidden place and no music of that day. Until it comes, this one is empty. */
function startAnew() {
  finish();
  born = undefined;
  clearTimeout(settled);
  silence();
  document.body.replaceChildren();
  location.reload();
}
const kept = () => numberOf(load("birth", "", (value) => typeof value === "string"));
$("#forget").onclick = () => {
  forget("birth");
  forget("plotted");
  startAnew();
};
$("#about").onclick = () => $<HTMLDialogElement>("#story").showModal();

function showMusic() {
  $("#mute").style.opacity = music.isOn() ? "0" : "1";
  for (const option of all<HTMLInputElement>('[name="music"]')) option.checked = (option.value === "mine") === music.isOn();
}
$("#tunes").onchange = (event) => {
  music.choose((event.target as HTMLInputElement).value === "mine");
  showMusic();
};
/** Another tab may have forgotten the date, also while this one waited in the history of the browser. */
function compare() {
  if (born !== undefined && kept() !== born) startAnew();
}
addEventListener("storage", () => {
  compare();
  // Nothing is left to show on a page that waits for the new one.
  if (!field.isConnected) return;
  music.recall();
  showMusic();
});

let timer: ReturnType<typeof setTimeout> | undefined;
/** A sleeping device is late with its timers, so the page looks at the clock again whenever it is shown. */
function look() {
  const next = now(), clock = new Date();
  clearTimeout(timer);
  timer = setTimeout(look, +new Date(clock.getFullYear(), clock.getMonth(), clock.getDate() + 1) - +clock);
  if (next === today) return;
  const stay = chosen !== today;
  today = next;
  field.max = dateOf(today);
  if (mistake === "future" && isPast(numberOf(field.value))) complain();
  if (born === undefined) return;
  // The clock can also go back, even to before the birth.
  if (!isPast(born)) return startAnew();
  finish();
  letGo();
  if (!stay) chosen = Math.max(today, born);
  layout(born, today, chosen - born);
  read();
}
document.addEventListener("visibilitychange", look);
addEventListener("pageshow", () => {
  compare();
  look();
});

speak(language);
showMusic();
field.max = dateOf(today);
look();
const birth = kept();
if (isPast(birth)) begin(birth!);
else {
  // Browsers like to fill a field again after a reload.
  field.value = "";
  complain();
  showFigures();
  layout(undefined, today);
}
const watcher = new ResizeObserver(() => {
  if (size.width === chart.clientWidth && size.height === chart.clientHeight && size.road === road.clientHeight) return;
  finish();
  letGo();
  layout(born, today, born === undefined ? undefined : chosen - born);
});
for (const drawn of [chart, road]) watcher.observe(drawn);
