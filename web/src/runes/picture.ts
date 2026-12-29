import flax from "../art/flax.svg";
import mark from "../art/mark.svg";
import oats from "../art/oats.avif";
import pouch from "../art/pouch.avif";
import type { Drawn } from "./cloth.tsx";
import { face } from "./stones.ts";

/** The words of one rune for the picture, and the find it is on. */
export type Card = Drawn & {
  kind: string; name: string; sign: string; legend: string; closing: string;
  date: string; address: string;
};

type Brush = CanvasRenderingContext2D;
type Stops = [number, string][];

// 4:5 stays whole in the chats, and the words are readable in a bubble of 300 pixels. A long story makes the picture taller.
const W = 1080, mid = W / 2;
const ink = "#29241e", accent = "#88331d", muted = "#574e43";
const serif = '"Source Serif 4 Variable"', sans = '"Golos Text Variable"';
const font = (size: number, family = serif, weight: number | string = 400) => `${weight} ${size}px ${family}`;

async function image(address: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = address;
  await img.decode();
  return img;
}

/** Everything that lies on the cloth. */
async function objects() {
  const [threads, sun, stalks, still] = await Promise.all([flax, mark, oats, pouch].map(image));
  return { threads: threads!, sun: sun!, stalks: stalks!, still: still! };
}

function ramp(gradient: CanvasGradient, stops: Stops) {
  for (const [at, colour] of stops) gradient.addColorStop(at, colour);
  return gradient;
}

function linen(threads: HTMLImageElement, H: number): Brush {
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

/** The address of the site and the date. */
function footer(c: Brush, sun: HTMLImageElement, address: string, date: string) {
  const { height } = c.canvas;
  c.drawImage(sun, 66, height - 83, 46, 46);
  label(c, address, 127, height - 47, font(40, sans, 500), muted, 560, "left");
  label(c, date, W - 66, height - 47, font(34, sans), muted, 303, "right");
}

/**
 * The letters of these words, or those of the device: a plainer picture is better than none.
 * Without the spaces: every file of a font has one, so a space would fetch all the alphabets.
 */
const letters = (face: string, words: string) => document.fonts.load(face, words.replace(/\s/g, "")).catch(() => []);
const file = (c: Brush) =>
  new Promise<Blob>((done, failed) => c.canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("no picture"))), "image/jpeg", 0.92));

// The picture is drawn on the device. Nothing leaves it before the person chooses where to.

/** One rune, its legend and what it says about now. */
export async function day({ kind, name, sign, legend, closing, date, address, ...drawn }: Card): Promise<Blob> {
  const words = [kind, name, sign, legend, closing, date, address].join(" ");
  const faces = [font(61), font(61, serif, "italic"), font(46, sans)].map((face) => letters(face, words));
  const [{ threads, sun, stalks, still }, carved] = await Promise.all([objects(), face(drawn.piece, drawn), ...faces]);

  const width = 938, gap = 18;
  const ruler = document.createElement("canvas").getContext("2d")!;
  const set = (size: number) => {
    ruler.font = font(size);
    const tale = legend.split("\n\n").map((part) => wrap(ruler, part, width));
    ruler.font = font(size, serif, "italic");
    const last = wrap(ruler, closing, width);
    return { size, tale, last, height: (tale.flat().length + last.length) * size * 1.21 + (tale.length - 1) * gap + 24 };
  };
  // A longer legend takes its space from the stone before the type gets smaller. A whole story makes the picture taller.
  let text = set(50);
  while (text.height > 640 && text.size > 36) text = set(text.size - 1);
  const long = text.height > 640;
  if (long) text = set(42);
  const { size, tale, last, height } = text;
  const H = long ? Math.ceil(height) + 710 : 1350;
  const top = H - 132 - height;

  const c = linen(threads, H);
  lay(c, still, 12, 236, 640, 4, 180);
  lay(c, stalks, 965, 300, 460, -3, 45);
  label(c, kind, mid, 95, font(46, sans, 500), muted, 530);
  const board = Math.min(344, (top - 330) / 1.55);
  const center = (top - 48) / 2;
  lay(c, carved, mid, center, board * 1.6, -6);
  label(c, name, mid, top - 92, font(100, serif, 500), ink, 900);
  label(c, sign, mid, top - 31, font(44, sans, 600), accent, 932);
  let y = top + size * 0.85;
  for (const part of tale) {
    for (const row of part) {
      label(c, row, mid, y, font(size), ink, width);
      y += size * 1.21;
    }
    y += gap;
  }
  y += 24 - gap;
  for (const row of last) {
    label(c, row, mid, y, font(size, serif, "italic"), accent, width);
    y += size * 1.21;
  }
  footer(c, sun, address, date);
  return file(c);
}
