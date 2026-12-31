/** Body, heart and mind, and how many days each of their waves lasts. */
export const waves = { body: 23, heart: 28, mind: 33 };
export type Wave = keyof typeof waves;
export const names = Object.keys(waves) as Wave[];

/** The number of a date like "2026-12-30": whole days, without hours and time zones. Not a date, no number. */
export function numberOf(date: string): number | undefined {
  const day = Date.parse(date) / 864e5;
  return Number.isInteger(day) && dateOf(day) === date && date > "0001" ? day : undefined;
}
export const dateOf = (day: number) => new Date(day * 864e5).toISOString().slice(0, 10);
/** The last day a date field knows. */
export const latest = numberOf("9999-12-31")!;

/** Where a wave stands this many days after the birth, from -1 to 1. Zero is exact, so nothing hangs on the last digit. */
export const height = (wave: Wave, age: number) => {
  const length = waves[wave];
  return (2 * age) % length === 0 ? 0 : Math.sin((2 * Math.PI * (age % length)) / length);
};
/** The same like a battery: 0 is empty, 100 is full. */
export const charge = (wave: Wave, age: number) => Math.round(50 + 50 * height(wave, age));
/** The overall rhythm is the mean of the three numbers one sees, so everybody can check the sum. */
export const total = (age: number) => Math.round(names.reduce((sum, wave) => sum + charge(wave, age), 0) / 3);

/** Up is 1, down is -1. Hardly anybody would call five percent in three days a rise or a fall, that is 0. */
export function trend(age: number): number {
  const shift = total(age + 3) - total(age);
  return Math.abs(shift) > 5 ? Math.sign(shift) : 0;
}

/** What comes next, the top or the bottom, and in how many days. Each of them takes one whole day. */
export function turn(wave: Wave, age: number): { to: "top" | "bottom"; days: number } {
  const length = waves[wave], phase = age % length, top = Math.round(length / 4), bottom = Math.round((3 * length) / 4);
  return phase > top && phase <= bottom ? { to: "bottom", days: bottom - phase } : { to: "top", days: (top - phase + length) % length };
}

/** Asleep, worn out, tired, steady, lively, full of energy. From 40 to 59 is an ordinary working day. */
export const mood = (percent: number) => [15, 28, 40, 60, 82].filter((edge) => percent >= edge).length;
export const level = (percent: number) => (percent <= 35 ? "low" : percent < 65 ? "mid" : "high");

/** Which texts fit this day, see `Advice`. */
export function keys(age: number) {
  const levels = names.map((wave) => level(charge(wave, age))), way = ["Down", "Flat", "Up"][trend(age) + 1];
  const rows = names.map((wave, i) => {
    const { to, days } = turn(wave, age);
    return [wave, days ? levels[i] + (to === "top" ? "Up" : "Down") : to];
  });
  return { overall: mood(total(age)) + way!, day: levels.map((name) => name[0]).join(""), ...(Object.fromEntries(rows) as Record<Wave, string>) };
}

/** What the texts of this day promise: where the overall charge goes, and in how many days each wave leaves its level. */
export function ahead(age: number) {
  const way = trend(age);
  // A rise or a fall is told up to its turn. On the way the rounded numbers can rest, and tomorrow can still go the other way.
  let days = way ? 1 : 3;
  for (let n = 2; way; n++) {
    const further = (total(age + n) - total(age + days)) * way;
    if (further > 0) days = n;
    else if (further && n > 2) break;
  }
  const leaves = (wave: Wave) => {
    let n = 1;
    while (level(charge(wave, age + n)) === level(charge(wave, age))) n++;
    return n;
  };
  return { overall: { days, percent: total(age + days) }, ...(Object.fromEntries(names.map((wave) => [wave, leaves(wave)])) as Record<Wave, number>) };
}
