/** A line as the three coins give it: 6 is yin and changes, 7 is yang, 8 is yin, 9 is yang and changes. */
export type Line = 6 | 7 | 8 | 9;
/** The side of a coin that fell: they count 2 and 3. */
export type Coin = 2 | 3;

/** Six throws of three coins. Every side is equally likely, and no throw knows of another. */
export const cast = (): Coin[][] => Array.from({ length: 6 }, () => Array.from(crypto.getRandomValues(new Uint8Array(3)), (byte) => (byte % 2 ? 3 : 2)));
export function lineOf(coins: Coin[]): Line {
  if (coins.length !== 3) throw new RangeError("a line takes three coins");
  return coins.reduce((sum: number, coin) => sum + coin, 0) as Line;
}

export const isYang = (line: Line) => line % 2 === 1;
export const changes = (line: Line) => line === 6 || line === 9;
/** What a line has become when the change is over. */
export const after = (line: Line): Line => (line === 6 ? 7 : line === 9 ? 8 : line);

/** The numbers of the received order: a row for the lower three lines, a column for the upper three. */
const trigrams = ["111", "100", "010", "001", "000", "011", "101", "110"];
const order = [
  [1, 34, 5, 26, 11, 9, 14, 43],
  [25, 51, 3, 27, 24, 42, 21, 17],
  [6, 40, 29, 4, 7, 59, 64, 47],
  [33, 62, 39, 52, 15, 53, 56, 31],
  [12, 16, 8, 23, 2, 20, 35, 45],
  [44, 32, 48, 18, 46, 57, 50, 28],
  [13, 55, 63, 22, 36, 37, 30, 49],
  [10, 54, 60, 41, 19, 61, 38, 58],
];
/** The number of a hexagram, its lines counted from the bottom. */
export function numberOf(lines: Line[]): number {
  if (lines.length !== 6) throw new RangeError("a hexagram takes six lines");
  const sign = lines.map((line) => Number(isYang(line))).join("");
  return order[trigrams.indexOf(sign.slice(0, 3))]![trigrams.indexOf(sign.slice(3))]!;
}

/** A place in the book: 0 is the Judgment, 1 to 6 are the lines, 7 is the extra text that only hexagrams 1 and 2 have. */
export type Passage = { hexagram: number; line: number };

/** What to read, the leading text first. The rule is Zhu Xi's, *Yixue qimeng*, chapter 4. */
export function read(lines: Line[]): Passage[] {
  const first = numberOf(lines), second = numberOf(lines.map(after));
  const at = (changing: boolean) => [1, 2, 3, 4, 5, 6].filter((n) => changes(lines[n - 1]!) === changing);
  const moving = at(true), still = at(false), of = (hexagram: number) => (line: number): Passage => ({ hexagram, line });
  switch (moving.length) {
    case 0: return [of(first)(0)];
    case 1: return moving.map(of(first));
    // Of two changing lines the upper one leads, of two that stay the lower one.
    case 2: return moving.reverse().map(of(first));
    case 3: return (moving[0] === 1 ? [first, second] : [second, first]).map((hexagram) => of(hexagram)(0));
    case 6: return [first <= 2 ? of(first)(7) : of(second)(0)];
    default: return still.map(of(second));
  }
}
