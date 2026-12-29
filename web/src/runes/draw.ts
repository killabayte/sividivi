import { canReverse, ids, type Side } from "./runes.ts";

const word = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

/** A whole number below `n`, each equally likely. Values after the last full run of `n` are thrown away. */
export function below(n: number, random = word): number {
  const end = 2 ** 32 - (2 ** 32 % n);
  let value = random();
  while (value >= end) value = random();
  return value % n;
}

/** Fisher-Yates. The order is fixed once, when the stones fall. */
export function shuffle<T>(things: readonly T[]): T[] {
  const bag = [...things];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = below(i + 1);
    [bag[i], bag[j]] = [bag[j]!, bag[i]!];
  }
  return bag;
}

/** All runes in a new order, each as it fell. */
export const cast = (): Side[] => shuffle(ids).map((rune) => ({ rune, reversed: canReverse(rune) && below(2) === 1 }));

/** The calendar day of the device, for example 2026-12-31. */
export function today(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

/** The year which the New Year table is about, from 31 December to 14 January. Outside of these days there is no table. */
export function newYear(day: string): number | undefined {
  const year = Number(day.slice(0, 4)), date = day.slice(5);
  return date === "12-31" ? year + 1 : date <= "01-14" ? year : undefined;
}
