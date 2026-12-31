import { canReverse, ids, type Rune, type Side } from "./runes.ts";

/**
 * The 25 finds of the pouch and Odin's stone. A carving is a layer of its own and goes on any of them, so the back of a
 * find says nothing about its rune. `tall` is its height beside the others.
 *
 * How a carving sits on it: the centre and the height as parts of 600, the stretch, the angle, how much dust the groove
 * keeps, and whether fresh wood shows in it.
 */
const finds = {
  chalk: { tall: 0.71, seat: [0.008, 0.016, 0.56, 1.06, 7, 0] },
  oak: { tall: 0.79, seat: [-0.018, -0.003, 0.547, 1.03, -3, 1.052, true] },
  slate: { tall: 0.88, seat: [-0.011, 0.015, 0.531, 1.02, -5, 0.99] },
  brick: { tall: 0.87, seat: [0.001, -0.004, 0.551, 0.97, 13, 0] },
  basalt: { tall: 0.89, seat: [0.001, -0.031, 0.574, 0.98, 3, 1.02] },
  yew: { tall: 0.93, seat: [0.002, 0.002, 0.501, 0.94, 24, 0, true] },
  sandstone: { tall: 0.92, seat: [-0.004, 0.002, 0.501, 1.08, 5, 0] },
  dove: { tall: 0.64, seat: [0.052, 0, 0.484, 1.02, -15, 0] },
  lichen: { tall: 0.79, seat: [-0.013, 0.028, 0.528, 1.02, -4, 1] },
  rust: { tall: 0.62, seat: [-0.02, 0.033, 0.477, 1.11, -7, 0] },
  quartz: { tall: 0.95, seat: [-0.012, 0.009, 0.539, 1.01, 4, 0] },
  smoke: { tall: 0.84, seat: [-0.006, -0.013, 0.522, 0.99, 5, 0] },
  ash: { tall: 0.91, seat: [-0.001, -0.054, 0.519, 0.965, 2, 0] },
  flint: { tall: 0.87, seat: [0.009, 0.036, 0.509, 1.04, 3, 0] },
  serpentine: { tall: 0.79, seat: [0.008, -0.001, 0.568, 1.01, 4, 1.04] },
  driftwood: { tall: 1, seat: [0.004, 0.008, 0.491, 0.95, 1, 0] },
  granite: { tall: 0.82, seat: [0.002, -0.006, 0.529, 1.02, -3, 0] },
  shale: { tall: 0.74, seat: [-0.013, -0.012, 0.52, 1.05, 3, 1.045] },
  birch: { tall: 0.71, seat: [0.033, -0.027, 0.567, 1.03, -3, 0] },
  porphyry: { tall: 0.87, seat: [-0.016, 0.038, 0.495, 1.06, -6, 1.075] },
  shell: { tall: 0.69, seat: [0.006, -0.039, 0.517, 1.05, 1, 0] },
  banded: { tall: 0.9, seat: [-0.004, 0.046, 0.505, 1.05, 2, 0] },
  lava: { tall: 0.71, seat: [-0.007, 0.005, 0.527, 1.06, -4, 1.01] },
  gneiss: { tall: 0.82, seat: [0, -0.031, 0.53, 0.97, 2, 0] },
  antler: { tall: 0.7, seat: [0.001, -0.034, 0.534, 0.98, 4, 0] },
} satisfies Record<string, { tall: number; seat: Seat }>;
type Seat = [x: number, y: number, height: number, stretch: number, angle: number, dust: number, wood?: boolean];

export type Piece = keyof typeof finds;
export const pieces = Object.keys(finds) as Piece[];
export const isPiece = (value: unknown): value is Piece => typeof value === "string" && Object.hasOwn(finds, value);
export const tall = (piece: Piece) => finds[piece].tall;
/** For a rune that was kept before the runes lay on finds. */
export const usual = (rune: Rune): Piece => pieces[ids.indexOf(rune)]!;

const addresses = import.meta.glob<string>("../art/stones/*.avif", { eager: true, query: "?url", import: "default" });

/** The light falls from the same side on a reversed rune, so its carving is another picture. */
const groove = ({ rune, reversed }: Side) => (reversed ? `${rune}-reversed` : rune);
const grooves = ids.flatMap((rune) => (rune === "blank" ? [] : canReverse(rune) ? [false, true] : [false]).map((reversed) => groove({ rune, reversed })));

/** Every picture in one order, those of the first page before the others. */
const names = [...new Set(["driftwood", "granite", "quartz", "algiz", "raido", "ansuz", ...pieces, "odin", ...grooves])];
const arrive = new Map<string, (picture: HTMLImageElement) => void>();
/** Each waits until its picture is here. Nothing asks for a single one: that would tell the host a rune. */
const pictures = new Map(names.map((name) => [name, new Promise<HTMLImageElement>((here) => arrive.set(name, here))]));
const picture = (name: string) => pictures.get(name)!;

/** Gives up after `patience` milliseconds, or one that hangs would keep the others from being asked for again. */
async function bring(name: string, patience: number) {
  const late = new AbortController();
  const timer = setTimeout(() => late.abort(), patience);
  let address = "";
  try {
    const answer = await fetch(addresses[`../art/stones/${name}.avif`]!, { signal: late.signal });
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    const img = new Image();
    img.src = address = URL.createObjectURL(await answer.blob());
    await Promise.race([img.decode(), new Promise((_, refuse) => late.signal.addEventListener("abort", refuse))]);
    arrive.get(name)!(img);
    arrive.delete(name);
  } catch (error) {
    URL.revokeObjectURL(address);
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

/** Asks for all of them, whatever is drawn, and then again for all that did not come, each time with more patience. */
export async function gather() {
  for (let round = 1; arrive.size; round *= 2) {
    await Promise.allSettled([...arrive.keys()].map((name) => bring(name, Math.min(round * 30_000, 900_000))));
    if (arrive.size) await new Promise((again) => setTimeout(again, Math.min(round * 2000, 60_000)));
  }
}
/** When all of them are here. */
export const gathered = Promise.all(pictures.values());

type Pixels = { w: number; h: number; p: Uint8ClampedArray };

function read(img: HTMLImageElement | HTMLCanvasElement): Pixels {
  const canvas = document.createElement("canvas");
  const w = (canvas.width = img.width), h = (canvas.height = img.height);
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  c.drawImage(img, 0, 0);
  return { w, h, p: c.getImageData(0, 0, w, h).data };
}

function paint({ w, h, p }: Pixels, canvas = document.createElement("canvas")) {
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.putImageData(new ImageData(p as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0);
  return canvas;
}

/**
 * Cuts a groove into a find, in place. The map of a groove holds its light in red, its depth in green and its dust in
 * blue. The stone keeps its own grain and colour, and one wall of the cut catches the light.
 */
function carve({ w, h, p }: Pixels, cut: Pixels, [dx, dy, height, stretch, angle, dust, wood]: Seat) {
  const { w: W, h: H, p: map } = cut;
  const X = w / 2 + 600 * dx, Y = h / 2 + 600 * dy, scale = 400 / (height * 600);
  const cos = Math.cos((angle * Math.PI) / 180), sin = Math.sin((angle * Math.PI) / 180);
  const mean = [0, 0, 0];
  let count = 0;
  for (let y = Math.round(Y) - 100; y < Y + 100; y += 5)
    for (let x = Math.round(X) - 90; x < X + 90; x += 5) {
      for (let k = 0; k < 3; k++) mean[k]! += p[(y * w + x) * 4 + k]!;
      count++;
    }
  for (let k = 0; k < 3; k++) mean[k]! /= count;
  const gray = mean[0]! * 0.27 + mean[1]! * 0.62 + mean[2]! * 0.11;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let u = (((x - X) * cos + (y - Y) * sin) * scale) / stretch + W / 2;
      let v = (-(x - X) * sin + (y - Y) * cos) * scale + H / 2;
      if (u < 0 || u >= W - 1 || v < 0 || v >= H - 1) continue;
      const at = ((v | 0) * W + (u | 0)) * 4, n = (y * w + x) * 4;
      u %= 1;
      v %= 1;
      const between = (k: number) =>
        ((1 - u) * ((1 - v) * map[at + k]! + v * map[at + k + 4 * W]!) + u * ((1 - v) * map[at + 4 + k]! + v * map[at + 4 + k + 4 * W]!)) / 255;
      const cover = between(3);
      if (cover < 0.01) continue;
      const light = between(0), depth = between(1), powder = between(2);
      const rim = Math.max(0, 1 - 3.1 * depth);
      const filled = Math.min(1, powder * 0.74) * (1 - 0.4 * light);
      const worn = (0.655 + 0.345 * powder) * Math.min(1, 2.48 * depth);
      for (let k = 0; k < 3; k++) {
        const own = p[n + k]!, grain = own - mean[k]!, hue = mean[k]! - gray;
        const lit = (own * 0.74 + [110, 95, 78][k]!) * light * (1 + rim * 0.38) + [8, 5, 3][k]!;
        const tone = Math.min(lit, own * 0.77 + [103, 94, 83][k]!);
        let value: number;
        if (wood) {
          const fresh = 169 + light * 100 + powder * 26 + 0.63 * grain + 0.36 * hue + [15, 1, -21][k]!;
          value = tone + (fresh - tone) * Math.min(1, Math.max(0, 3.8 * depth + 0.41 * light - 0.2));
        } else {
          const core = (mean[k]! * 0.13 + hue * 0.2 + [22, 10, 5][k]!) * (0.68 + light * 1.1) + 0.09 * grain;
          const deep = tone * (1 - filled) + core * filled;
          const pale = 1.02 * hue + 0.27 * grain + Math.min(214, 7 + gray * 0.084 + light * 195 + worn * (104 + gray * 0.3));
          value = deep + (pale - deep) * dust;
        }
        p[n + k] = own + (Math.min(255, Math.max(0, value)) - own) * cover;
      }
    }
}

// How strongly the light falls off towards the rim of each of the fifteen finds we can turn.
const falloff: Partial<Record<Piece, number>> = {
  chalk: 144, oak: 60, slate: 98, brick: 122, basalt: 80, yew: 52, dove: 118, flint: 102,
  serpentine: 93, granite: 136, shale: 82, birch: 36, porphyry: 90, shell: 116, gneiss: 100,
};

/** The outline tells us which way the surface slopes. Measure both the round of the stone and its narrow rim. */
function light({ w, h, p }: Pixels, high: Pixels, strength: number) {
  // Summed area of the silhouette, so each rectangle costs four lookups whatever its size.
  const area = new Int32Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0, row = 0; x < w; x++) {
      const i = y * w + x;
      row += p[4 * i + 3]!;
      area[i] = row + (area[i - w] ?? 0);
    }
  const scales = [[56, 0.38], [202, 0.62]] as const;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const row = y * w, i = 4 * (row + x);
      if (!p[i + 3]) continue;
      let across = 0, down = 0;
      for (const [r, weight] of scales) {
        const left = Math.max(0, x - r), right = Math.min(w - 1, x + r);
        const top = Math.max(0, y - r) * w, bottom = Math.min(h - 1, y + r) * w;
        const nw = area[top + left]!, ne = area[top + right]!, sw = area[bottom + left]!, se = area[bottom + right]!;
        const gain = strength * weight / (2 * r * r * 255);
        across += (2 * (area[bottom + x]! - area[top + x]!) + nw + ne - sw - se) * gain;
        down += (2 * (area[row + right]! - area[row + left]!) + nw - ne + sw - se) * gain;
      }
      // At a quarter turn the light has crossed the stone vertically. At a half turn it has crossed both ways.
      for (let k = i; k < i + 3; k++) {
        high.p[k] = high.p[k]! + down;
        p[k] = p[k]! + down + across;
      }
    }
}

/**
 * Paints a find as it is lit after a quarter and after a half turn. Both line up with it grain for grain. The carved find
 * is made last: held while a picture never comes, it would stay in memory. Gives up as soon as nobody `waits`.
 */
export async function relight(piece: Piece, rune: Rune, waits: () => [quarter: HTMLCanvasElement, half: HTMLCanvasElement] | undefined) {
  const [back, cut] = await Promise.all([picture(piece), picture(`${rune}-reversed`)]);
  if (!waits()) return;
  const front = await face(piece, { rune, reversed: false }), canvases = waits();
  if (!canvases) return;
  const [quarter, half] = canvases, high = read(front), other = read(back);
  light(other, high, falloff[piece]!);
  // The reversed carving is already upside down. Align it with the grain before the whole find rotates.
  const seat: Seat = [...finds[piece].seat];
  seat[4] += 180;
  carve(other, read(cut), seat);
  paint(high, quarter);
  paint(other, half);
}

const faces = new Map<string, Promise<HTMLCanvasElement>>();
/** A find with its rune, or its back without one. The blank rune is a stone of its own. */
export function face(piece: Piece, side?: Side): Promise<HTMLCanvasElement | HTMLImageElement> {
  if (!side) return picture(piece);
  if (side.rune === "blank") return picture("odin");
  const key = `${piece} ${groove(side)}`;
  let one = faces.get(key);
  if (!one) {
    one = Promise.all([picture(piece), picture(groove(side))]).then(([back, cut]) => {
      const pixels = read(back);
      carve(pixels, read(cut), finds[piece].seat);
      return paint(pixels);
    });
    faces.set(key, one);
    one.catch(() => faces.delete(key));
    // Keep at most 24 carved canvases in memory.
    if (faces.size > 24) faces.delete(faces.keys().next().value!);
  }
  return one;
}
