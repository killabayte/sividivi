import flax from "../art/flax.svg";
import mandarin from "../art/mandarin.avif";
import mark from "../art/mark.svg";
import oats from "../art/oats.avif";
import pouch from "../art/pouch.avif";
import type { Rune } from "./runes.ts";
import { face, tall, type Piece } from "./stones.ts";

/** The words of one rune for the picture, and the find it is on. */
export type Card = {
  kind: string; name: string; sign: string; legend: string; closing: string;
  rune: Rune; piece: Piece; date: string; address: string;
};

/** A guest of the New Year table. */
export type Person = { name: string; rune: Rune; piece: Piece; essence: string };

type Brush = CanvasRenderingContext2D;
type Stops = [number, string][];

// 4:5 stays whole in the chats, and the words are readable in a bubble of 300 pixels.
const W = 1080, H = 1350, mid = W / 2;
const ink = "#29241e", accent = "#88331d", muted = "#574e43";
const serif = '"Source Serif 4 Variable"', sans = '"Golos Text Variable"';
const font = (size: number, family = serif, weight: number | string = 400) => `${weight} ${size}px ${family}`;

async function image(address: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = address;
  await img.decode();
  return img;
}

/** Everything that lies on the cloth. `piece` is the pouch or the fruit. */
async function objects(piece: string) {
  const [threads, sun, stalks, still] = await Promise.all([flax, mark, oats, piece].map(image));
  return { threads: threads!, sun: sun!, stalks: stalks!, still: still! };
}

function ramp(gradient: CanvasGradient, stops: Stops) {
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  return gradient;
}

function linen(threads: HTMLImageElement): Brush {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingQuality = "high";
  function wash(gradient: CanvasGradient, stops: Stops) {
    c.fillStyle = ramp(gradient, stops);
    c.fillRect(0, 0, W, H);
  }
  wash(c.createLinearGradient(-90, 0, 1250, 1170),
    [[0, "#dfd8cc"], [0.36, "#f8f6f0"], [0.74, "#eeeae0"], [1, "#dcd5c7"]]);
  wash(c.createRadialGradient(91, 0, 0, 91, 0, 1100), [[0, "#fffef9db"], [1, "#fffef900"]]);
  wash(c.createRadialGradient(1020, 300, 0, 1020, 300, 680), [[0, "#fcfbf5a1"], [1, "#fcfbf500"]]);
  // The broad creases don't repeat. Only the threads do.
  wash(c.createLinearGradient(0, 0, 540, 348),
    [[0, "#705d4000"], [0.26, "#705d4000"], [0.36, "#63503814"], [0.43, "#fffdf731"], [0.62, "#fffdf700"]]);
  wash(c.createLinearGradient(570, 600, 830, 1210),
    [[0, "#45270800"], [0.57, "#45270800"], [0.75, "#4527080c"], [0.8, "#fffdf52c"], [0.95, "#fffdf500"]]);
  wash(c.createLinearGradient(740, 1010, 1100, 1070),
    [[0, "#38220000"], [0.54, "#3822000b"], [0.65, "#fffdf537"], [0.86, "#22150208"], [1, "#22150200"]]);
  c.save();
  c.globalAlpha = 0.34;
  for (let x = 0; x < W; x += 432)
    for (let y = 0; y < H; y += 432) c.drawImage(threads, x, y, 432, 432);
  c.restore();
  return c;
}

/** Lays a thing on the cloth with its middle at `x` and `y`. `size` is its height, and a thick one throws a long shadow. */
function lay(c: Brush, thing: CanvasImageSource & { width: number; height: number }, x: number, y: number, size: number, angle: number, thick = size) {
  const width = size * thing.width / thing.height;
  c.save();
  // Canvas shadows use the pixels of the picture, also after a turn. The light stays where it is.
  for (const [across, down, blur, color] of [[0.08, 0.1, 0.09, "#442a1240"], [0.035, 0.05, 0.045, "#442a1266"], [0.01, 0.016, 0.02, "#442a1299"]] as const) {
    c.setTransform(1, 0, 0, 1, x, y);
    c.rotate(angle * Math.PI / 180);
    c.shadowOffsetX = across * thick;
    c.shadowOffsetY = down * thick;
    c.shadowBlur = blur * thick;
    c.shadowColor = color;
    c.drawImage(thing, -width / 2, -size / 2, width, size);
  }
  c.restore();
}

function label(c: Brush, text: string, x: number, baseline: number, face: string, color: string, width: number, align: CanvasTextAlign = "center") {
  c.font = face;
  c.fillStyle = color;
  c.textAlign = align;
  c.fillText(text, x, baseline, width);
}

// Choose breaks by measured width, then balance adjacent lines to avoid a lone last word.
function wrap(c: Brush, text: string, width: number): string[] {
  const words = text.trim().split(/\s+/u);
  const rows: string[] = [];
  let row = "";
  for (const word of words) {
    const trial = row ? row + " " + word : word;
    if (row && c.measureText(trial).width > width) {
      rows.push(row);
      row = word;
    } else row = trial;
  }
  rows.push(row);
  for (let i = rows.length - 1; i > 0; --i) {
    const left = rows[i - 1]!.split(" ");
    while (left.length > 1) {
      const right = left.pop() + " " + rows[i];
      if (c.measureText(right).width >= c.measureText(rows[i - 1]!).width) break;
      rows[i - 1] = left.join(" ");
      rows[i] = right;
    }
  }
  return rows;
}

/** The address of the site, in the middle when there is no date beside it. */
function footer(c: Brush, sun: HTMLImageElement, address: string, date?: string) {
  const face = font(40, sans, 500);
  c.font = face;
  const x = date ? 66 : mid - (c.measureText(address).width + 61) / 2;
  c.drawImage(sun, x, 1267, 46, 46);
  label(c, address, x + 61, 1303, face, muted, 560, "left");
  if (date) label(c, date, W - 66, 1303, font(34, sans), muted, 303, "right");
}

/**
 * The letters of these words, or those of the device: a plainer picture is better than none.
 * Without the spaces: every file of a font has one, so a space would fetch all the alphabets.
 */
const letters = (face: string, words: string) => document.fonts.load(face, words.replace(/\s/g, "")).catch(() => []);
const file = (c: Brush) =>
  new Promise<Blob>((done, failed) => c.canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("no picture"))), "image/jpeg", 0.92));

// Both pictures are drawn on the device. Nothing leaves it before the person chooses where to.

/** One rune, its legend and what it says about now. */
export async function day({ kind, name, sign, legend, closing, rune, piece, date, address }: Card): Promise<Blob> {
  const words = [kind, name, sign, legend, closing, date, address].join(" ");
  const faces = [font(61), font(61, serif, "italic"), font(46, sans)].map((face) => letters(face, words));
  const [{ threads, sun, stalks, still }, carved] = await Promise.all([objects(pouch), face(piece, rune), ...faces]);
  const c = linen(threads);
  lay(c, still, 12, 236, 640, 4, 180);
  lay(c, stalks, 965, 300, 460, -3, 45);
  label(c, kind, mid, 95, font(46, sans, 500), muted, 530);

  // A longer legend takes its space from the stone before the type gets smaller.
  const width = 938;
  let size = 50, tale: string[], last: string[], height: number;
  do {
    c.font = font(size);
    tale = wrap(c, legend, width);
    c.font = font(size, serif, "italic");
    last = wrap(c, closing, width);
    height = (tale.length + last.length) * size * 1.21 + 24;
    if (height <= 640 || size === 36) break;
    size -= 1;
  } while (true);
  const top = 1218 - height;
  const board = Math.min(344, (top - 330) / 1.55);
  const center = (top - 48) / 2;
  lay(c, carved, mid, center, board * 1.6, -6);
  label(c, name, mid, top - 92, font(100, serif, 500), ink, 900);
  label(c, sign, mid, top - 31, font(44, sans, 600), accent, 932);
  let y = top + size * 0.85;
  for (const row of tale) {
    label(c, row, mid, y, font(size), ink, width);
    y += size * 1.21;
  }
  y += 24;
  for (const row of last) {
    label(c, row, mid, y, font(size, serif, "italic"), accent, width);
    y += size * 1.21;
  }
  footer(c, sun, address, date);
  return file(c);
}

// How many people sit in each row, by the size of the company.
const plans = [
  [], [1], [2], [1, 2], [2, 2], [2, 3], [3, 3], [2, 3, 2],
  [3, 2, 3], [3, 3, 3], [2, 3, 3, 2], [3, 3, 3, 2], [3, 3, 3, 3],
];
const leans = [-7, 6, -3, 8, -5, 4, -8, 3, 7, -4, 6, -6];

/** A long name takes two lines. */
function guestName(c: Brush, name: string, width: number, size: number): string[] {
  c.font = font(size, serif, 600);
  if (c.measureText(name).width <= width * 1.12) return [name];
  // Keep the hyphen with the first half of a double name.
  let best: string[] | undefined, limit = width * 1.3;
  for (const match of name.matchAll(/[\s\u2010\u2011-]/gu)) {
    const at = match.index + 1;
    const pair = [name.slice(0, at).trim(), name.slice(at).trim()];
    const longest = Math.max(...pair.map(part => c.measureText(part).width));
    if (pair.every(Boolean) && longest <= limit) {
      best = pair;
      limit = longest;
    }
  }
  if (best) return best;
  // A long single name has no natural space. Halve it by its width, and keep every accent with its letter.
  const signs = Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(name), ({ segment }) => segment);
  const halves = signs.slice(1).map((_, i) => [signs.slice(0, i + 1).join(""), signs.slice(i + 1).join("")]);
  const wider = (pair: string[]) => Math.max(...pair.map((part) => c.measureText(part).width));
  return halves.reduce((best, pair) => (wider(pair) < wider(best) ? pair : best));
}

/** The runes of the whole table, from one person to twelve. */
export async function year({ title, people, address }: { title: string; people: Person[]; address: string }): Promise<Blob> {
  const names = people.map((person) => person.name).join(" ");
  const [{ threads, sun, stalks, still }, carved] = await Promise.all([
    objects(mandarin), Promise.all(people.map(({ piece, rune }) => face(piece, rune))), letters(font(80, serif, 600), title + names), letters(font(49, sans, 600), address + people.map((person) => person.essence).join(" ")),
  ]);
  const plan = plans[people.length]!;
  const c = linen(threads);
  const count = plan.length;
  const room = [0, 1000, 528, 362, 274][count]!;
  const [size, left, top] = ([[430, 60, 390], [290, 38, 280], [196, 22, 200]] as const)[plan[0]! - 1]!;
  lay(c, still, left, top, size, -6, size * 0.6);
  // Keep the stalks clear of the last name, even when it runs to two lines.
  const last = people.at(-1)!;
  c.font = font(people.length === 1 ? 104 : count === 1 ? 80 : 68, serif, 600);
  const nameWidth = c.measureText(last.name).width;
  c.font = font(count === 1 ? 57 : 49, sans, 600);
  const clearance = Math.max(nameWidth, c.measureText(last.essence).width) / 2;
  if (people.length === 1 && clearance < 278) lay(c, stalks, 985, 1035, 500, -3, 50);
  else if (people.length <= 4 && clearance < 136) lay(c, stalks, 1030, 1150, 380, -3, 40);
  else lay(c, stalks, 985, 1295, 300, -43, 30);
  const head = count === 4 ? 81 : 90;
  label(c, title, mid, count === 4 ? 104 : 132, font(head, serif, 500), ink, 960);

  let index = 0;
  plan.forEach((columns, row) => {
    const pitch = columns === 2 ? (people.length === 2 ? 475 : 444) : 342;
    const width = columns === 1 ? 774 : pitch - 26;
    const nameSize = [0, columns === 1 ? 104 : 80, 68, 57, 51][count]!;
    const runeSize = [0, 57, 49, 44, 40][count]!;
    const written = people.slice(index, index + columns).map(p => guestName(c, p.name, width, nameSize));
    const extra = written.some(n => n.length > 1) ? nameSize : 0;
    const maxBoard = [0, columns === 1 ? 456 : 325, 214, 146, 108][count]!;
    const board = Math.min(maxBoard, (room - nameSize - extra - runeSize - (count === 4 ? 34 : 56)) / 1.54);
    const rowY = [0, 688, 700, 705, 687][count]! + (row - (count - 1) / 2) * room;
    const gap = [0, 60, 32, 21, 14][count]!;
    const h = board * 1.52 + gap + nameSize + extra + runeSize * 1.15;
    for (let j = 0; j < columns; ++j) {
      const person = people[index]!, name = written[j]!, x = mid + (j - (columns - 1) / 2) * pitch;
      const y = rowY - h / 2;
      lay(c, carved[index]!, x, y + board * 0.76, board * 1.6 * tall(person.piece), leans[index]!);
      const first = y + board * 1.52 + gap + nameSize * 0.8 + (name.length === 1 ? extra / 2 : 0);
      name.forEach((part, k) => label(c, part, x, first + k * nameSize, font(nameSize, serif, 600), ink, width));
      label(c, person.essence, x, first + (name.length - 1) * nameSize + runeSize * 1.14, font(runeSize, sans, 600), accent, width);
      index++;
    }
  });
  footer(c, sun, address);
  return file(c);
}
