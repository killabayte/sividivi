import assert from "node:assert/strict";
import { test } from "node:test";
import { lineOf, numberOf, read, toss, type Coin, type Line } from "../src/changes/book.ts";

const sides: Coin[] = [2, 3], kinds: Line[] = [6, 7, 8, 9];
/** Every way in which `length` places can be filled. */
const every = <T>(from: T[], length: number): T[][] => (length ? every(from, length - 1).flatMap((row) => from.map((one) => [...row, one])) : [[]]);
const all = every(kinds, 6);

test("three coins give a changing line in one throw of eight, for yin as for yang", (context) => {
  const counted = every(sides, 3).map(lineOf);
  assert.deepEqual(counted, [6, 7, 7, 8, 7, 8, 8, 9]);
  // An even byte is a 2, an odd one a 3. Eight throws take the eight ways one after another.
  let n = 0;
  context.mock.method(crypto, "getRandomValues", (bytes: Uint8Array) => {
    const way = n++;
    bytes.forEach((_, i) => (bytes[i] = 100 + 2 * i + ((way >> (2 - i)) & 1)));
    return bytes;
  });
  assert.deepEqual(Array.from({ length: 8 }, toss), every(sides, 3));
  context.mock.restoreAll();
  const fallen = Array.from({ length: 1200 }, toss).flat();
  assert.equal(fallen.length, 3600);
  assert.ok(sides.every((side) => fallen.includes(side)) && fallen.every((coin) => sides.includes(coin)));
  assert.throws(() => lineOf([3, 3]), RangeError);
});

/** The 64 in the received order, from the bottom line up, 1 is yang. After the list of Richard S. Cook, 1998, who writes them from the top. */
const received = `
  111111 000000 100010 010001 111010 010111 010000 000010
  111011 110111 111000 000111 101111 111101 001000 000100
  100110 011001 110000 000011 100101 101001 000001 100000
  100111 111001 100001 011110 010010 101101 001110 011100
  001111 111100 000101 101000 101011 110101 001010 010100
  110001 100011 111110 011111 000110 011000 010110 011010
  101110 011101 100100 001001 001011 110100 101100 001101
  011011 110110 010011 110010 110011 001100 101010 010101
`.trim().split(/\s+/);

test("64 hexagrams in the received order", () => {
  assert.equal(new Set(received).size, 64);
  received.forEach((sign, i) => {
    for (const [yin, yang] of [[8, 7], [6, 9]] as const) assert.equal(numberOf([...sign].map((one) => (one === "1" ? yang : yin))), i + 1);
  });
  assert.throws(() => numberOf([7, 7, 7, 7, 7]), RangeError);
});

test("written examples of what to read", () => {
  const says = (lines: string, ...passages: [number, number][]) =>
    assert.deepEqual(read([...lines].map(Number) as Line[]).map(({ hexagram, line }) => [hexagram, line]), passages, lines);
  // Waiting, nothing changes.
  says("777878", [5, 0]);
  // The well, its third line.
  says("879878", [48, 3]);
  // Heaven with two changing lines: the upper one leads.
  says("979777", [1, 3], [1, 1]);
  // Three lines, the first among them: Heaven leads, then Standstill. Without the first line the second hexagram leads.
  says("999777", [1, 0], [12, 0]);
  says("977799", [1, 0], [32, 0]);
  says("799977", [42, 0], [1, 0]);
  // Four and five: the lines that stay, in the second hexagram, the lower one leads.
  says("999977", [20, 5], [20, 6]);
  says("999997", [23, 6]);
  // All six: Heaven and Earth have a text of their own.
  says("999999", [1, 7]);
  says("666666", [2, 7]);
  says("966696", [50, 0]);
});

test("every throw leads to the texts of the table in docs/DESIGN.md, in its order", () => {
  assert.equal(all.length, 4096);
  for (const lines of all) {
    const sign = (which: (line: Line) => boolean) => received.indexOf(lines.map((line) => Number(which(line))).join("")) + 1;
    const first = sign((line) => line === 7 || line === 9), second = sign((line) => line === 7 || line === 6);
    const moving: number[] = [], still: number[] = [];
    lines.forEach((line, i) => (line === 6 || line === 9 ? moving : still).push(i + 1));
    const table: [number, number | undefined][][] = [
      [[first, 0]],
      [[first, moving[0]]],
      [[first, moving[1]], [first, moving[0]]],
      moving[0] === 1 ? [[first, 0], [second, 0]] : [[second, 0], [first, 0]],
      [[second, still[0]], [second, still[1]]],
      [[second, still[0]]],
      [first === 1 || first === 2 ? [first, 7] : [second, 0]],
    ];
    assert.deepEqual(read(lines).map(({ hexagram, line }) => [hexagram, line]), table[moving.length], lines.join(""));
  }
});
