import { ahead, keys, names, waves, type Wave } from "./waves.ts";

/** Written in advance, one file for each language. A task may be kept for working days or for free ones. */
export type Task = { when: "work" | "free" | "any"; text: string };
type Texts = Record<string, string[]>;
export type Advice = { moments: Moments; title: Texts; day: Texts; ahead: Texts; deed: Record<string, Task[]> } & Record<Wave, Texts>;
/** Tomorrow, the days of the week from Monday, and a date for all that is further away. */
export type Moments = Record<"on" | "by" | "until" | "for", string[]>;

const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;
/** Saturday, Sunday and New Year's Day. The number of a day counts from 1 January 1970, a Thursday. */
export function isFree(day: number): boolean {
  return weekday(day) > 4 || new Date(day * 864e5).toISOString().slice(5, 10) === "01-01";
}

// Every key has at least two texts, so the next day always brings another one.
const nth = <T>(list: T[], n: number) => list[n % list.length]!;

/** The next day brings another task while the state stays, also where a working day meets a free one. */
function task(advice: Advice, age: number, day: number): Task {
  const key = keys(age).day, wrong = isFree(day) ? "work" : "free", list = advice.deed[key]!.filter(({ when }) => when !== wrong);
  const last = age && keys(age - 1).day === key ? task(advice, age - 1, day - 1) : undefined;
  return nth(list.filter((other) => other !== last), age);
}

/** Puts the day that lies so far ahead into a text, and begins the sentences with a capital. */
function fill(text: string, { moments }: Advice, day: number, dates: Intl.DateTimeFormat, { days, percent }: { days: number; percent?: number }) {
  const place = days < 2 ? 0 : days < 7 ? 1 + weekday(day + days) : 8;
  return text
    .replace(/\{(on|by|until|for)\}/g, (_, form: keyof Moments) => moments[form][place]!)
    .replace("{date}", () => dates.format((day + days) * 864e5))
    .replace("{percent}", String(percent))
    .replace(/(^|[.!?] )(\p{Ll})/gu, (_, before: string, letter: string) => before + letter.toUpperCase());
}

/** What the page says to somebody this many days after their birth. `dates` writes a day and a month. */
export function read(advice: Advice, age: number, day: number, dates: Intl.DateTimeFormat) {
  const now = keys(age), next = ahead(age);
  return {
    title: nth(advice.title[now.overall]!, age),
    text: `${nth(advice.day[now.day]!, age)} ${fill(nth(advice.ahead[now.overall]!, age), advice, day, dates, next.overall)}`,
    deed: task(advice, age, day).text,
    ...(Object.fromEntries(names.map((wave) => {
      // A top or a bottom lasts one day, so there the text changes with every wave.
      const turning = now[wave] === "top" || now[wave] === "bottom", n = turning ? Math.floor(age / waves[wave]) : age;
      return [wave, fill(nth(advice[wave][now[wave]]!, n), advice, day, dates, { days: next[wave] })];
    })) as Record<Wave, string>),
  };
}
