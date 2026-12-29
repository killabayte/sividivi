import flax from "../art/flax.svg";
import mandarin from "../art/mandarin.svg";
import mark from "../art/mark.svg";
import oats from "../art/oats.svg";
import pouch from "../art/pouch.svg";
import { cuts, scratches, splinters } from "../slip.tsx";

/** The words of one rune for the picture, and the strokes and the cut of its slip. */
export type Card = {
  kind: string; name: string; sign: string; legend: string; closing: string;
  glyph: string; cut: number; date: string; address: string;
};

/** A guest of the New Year table. */
export type Person = { name: string; rune: string; glyph: string; cut: number };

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
  const [threads, knot, stalks, still, ...wood] = await Promise.all([flax, mark, oats, piece, ...cuts.map((cut) => cut.wood)].map(image));
  return { threads: threads!, knot: knot!, stalks: stalks!, still: still!, wood };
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

function board(c: Brush, wood: HTMLImageElement, edge: Path2D, glyph: string) {
  const side = ramp(c.createLinearGradient(2, 0, 107, 0), [
    [0, "#60371d"], [0.06, "#794624"], [0.13, "#b67a46"], [0.27, "#9c6037"],
    [0.43, "#b67a46"], [0.78, "#9c6037"], [0.91, "#794624"], [1, "#60371d"],
  ]);
  function stroke(path: Path2D, color: string | CanvasGradient, width: number, dx = 0, dy = 0) {
    c.save();
    c.translate(dx, dy);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(path);
    c.restore();
  }
  c.save();
  for (const [x, y] of [[2, 9], [1.8, 8], [1.2, 5], [0.5, 2]] as const) {
    c.save();
    c.translate(x, y);
    c.fillStyle = y === 9 ? "#60371d" : side;
    if (y === 9) stroke(edge, "#60371d", 1.2);
    c.fill(edge);
    c.restore();
  }
  stroke(new Path2D(splinters), "#60371d7a", 0.75);
  c.clip(edge);
  c.drawImage(wood, 0, 0, 110, 160);
  c.fillStyle = ramp(c.createLinearGradient(23, 2, 60, 158), [
    [0, "#fff6d833"], [0.35, "#fff6d808"], [0.77, "#38190005"], [1, "#28170a1f"],
  ]);
  c.fill(edge);
  stroke(edge, ramp(c.createLinearGradient(2, 2, 92, 158), [
    [0, "#fffcdf9e"], [0.27, "#fff7da40"], [0.53, "#ba7f501f"], [0.7, "#5224061c"], [1, "#60371da6"],
  ]), 10);
  stroke(edge, ramp(c.createLinearGradient(12, 2, 86, 158), [
    [0, "#ffffef99"], [0.4, "#fff4d52e"], [1, "#794624b8"],
  ]), 3);
  stroke(new Path2D(scratches.light), "#fff9dc61", 1.15);
  stroke(new Path2D(scratches.dark), "#79462475", 1.1);
  const rune = new Path2D(glyph);
  c.miterLimit = 5;
  stroke(rune, "#ffe4abe8", 8.5, 1, 1.4);
  stroke(rune, "#2a170e", 8.1, -0.6, -0.6);
  stroke(rune, "#804523", 6.8, 0.8, 0.7);
  stroke(rune, "#392015", 5.6, -0.4, -0.45);
  stroke(rune, "#2a170e7a", 1.15);
  c.restore();
}

function slip(c: Brush, wood: HTMLImageElement[], { glyph, cut }: { glyph: string; cut: number }, x: number, y: number, width: number, angle: number) {
  const kind = cut % cuts.length, edge = new Path2D(cuts[kind]!.edge);
  c.save();
  c.translate(x, y);
  c.rotate(angle * Math.PI / 180);
  c.scale(width / 112, width / 112);
  c.translate(-56, -85);
  // Canvas shadows use device pixels even after a rotation or scale.
  c.save();
  c.translate(3, 10);
  c.fillStyle = "#442a12b8";
  for (const [distance, blur, color] of [[0.13, 0.2, "#442a1257"], [0.067, 0.092, "#442a1275"], [0.025, 0.04, "#442a12ac"]] as const) {
    c.shadowOffsetX = 0.46 * distance * width;
    c.shadowOffsetY = 0.89 * distance * width;
    c.shadowBlur = blur * width;
    c.shadowColor = color;
    c.fill(edge);
  }
  c.restore();
  board(c, wood[kind]!, edge, glyph);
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
function footer(c: Brush, knot: HTMLImageElement, address: string, date?: string) {
  const face = font(40, sans, 500);
  c.font = face;
  const x = date ? 66 : mid - (c.measureText(address).width + 61) / 2;
  c.drawImage(knot, x, 1267, 46, 46);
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
export async function day({ kind, name, sign, legend, closing, glyph, cut, date, address }: Card): Promise<Blob> {
  const words = [kind, name, sign, legend, closing, date, address].join(" ");
  const faces = [font(61), font(61, serif, "italic"), font(46, sans)].map((face) => letters(face, words));
  const [{ threads, knot, stalks, still, wood }] = await Promise.all([objects(pouch), ...faces]);
  const c = linen(threads);
  c.drawImage(still, -235, -93, 548, 770);
  c.drawImage(stalks, 814, 65, 285, 475);
  label(c, kind, mid, 95, font(46, sans, 500), muted, 530);

  // A longer legend takes its space from the slip before the type gets smaller.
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
  slip(c, wood, { glyph, cut }, mid, center, board, -6);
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
  footer(c, knot, address, date);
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
  const [{ threads, knot, stalks, still, wood }] = await Promise.all([
    objects(mandarin), letters(font(80, serif, 600), title + names), letters(font(49, sans, 600), address + people.map((person) => person.rune).join(" ")),
  ]);
  const plan = plans[people.length]!;
  const c = linen(threads);
  const count = plan.length;
  const room = [0, 1000, 528, 362, 274][count]!;
  const [size, left, top] = ([[468, -164, 196], [316, -106, 148], [214, -75, 111]] as const)[plan[0]! - 1]!;
  c.drawImage(still, left, top, size, size * 340 / 388);
  // Keep the stalks clear of the last name, even when it runs to two lines.
  const last = people.at(-1)!;
  c.font = font(people.length === 1 ? 104 : count === 1 ? 80 : 68, serif, 600);
  const nameWidth = c.measureText(last.name).width;
  c.font = font(count === 1 ? 57 : 49, sans, 600);
  const clearance = Math.max(nameWidth, c.measureText(last.rune).width) / 2;
  if (people.length === 1 && clearance < 278) c.drawImage(stalks, 832, 776, 315, 525);
  else if (people.length <= 4 && clearance < 136) c.drawImage(stalks, 917, 957, 235, 392);
  else {
    c.save();
    c.translate(843, 1238);
    c.rotate(-0.7);
    c.drawImage(stalks, -46, 0, 187, 312);
    c.restore();
  }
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
      slip(c, wood, person, x, y + board * 0.76, board, leans[index]!);
      const first = y + board * 1.52 + gap + nameSize * 0.8 + (name.length === 1 ? extra / 2 : 0);
      name.forEach((part, k) => label(c, part, x, first + k * nameSize, font(nameSize, serif, 600), ink, width));
      label(c, person.rune, x, first + (name.length - 1) * nameSize + runeSize * 1.14, font(runeSize, sans, 600), accent, width);
      index++;
    }
  });
  footer(c, knot, address);
  return file(c);
}
