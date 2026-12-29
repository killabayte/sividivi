import flax from "../art/flax.svg";
import mark from "../art/mark.svg";
import oats from "../art/oats.svg";
import pouch from "../art/pouch.svg";
import { cuts, scratches, splinters } from "../slip.tsx";

/** The words of one rune for the picture, and the strokes and the cut of its slip. */
export type Card = {
  kind: string; name: string; sign: string; line: string; question: string;
  glyph: string; cut: number; date: string; address: string;
};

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

async function objects() {
  const [threads, knot, stalks, bag, ...wood] = await Promise.all([flax, mark, oats, pouch, ...cuts.map((cut) => cut.wood)].map(image));
  return { threads: threads!, knot: knot!, stalks: stalks!, bag: bag!, wood };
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

/** Draws the picture on the device. Nothing leaves it before the person chooses where to. */
export async function picture({ kind, name, sign, line, question, glyph, cut, date, address }: Card): Promise<Blob> {
  // Without the spaces: every file of a font has one, so a space would fetch all the alphabets.
  const words = [kind, name, sign, line, question, date, address].join("").replace(/\s/g, "");
  // A picture in the letters of the device is better than none.
  const faces = [font(61), font(61, serif, "italic"), font(46, sans)].map((face) => document.fonts.load(face, words).catch(() => []));
  const [{ threads, knot, stalks, bag, wood }] = await Promise.all([objects(), ...faces]);
  const c = linen(threads);
  c.drawImage(bag, -235, -93, 548, 770);
  c.drawImage(stalks, 814, 65, 285, 475);
  label(c, kind, mid, 95, font(46, sans, 500), muted, 530);

  // Let a longer reading borrow space from the wood before reducing the type.
  const width = 938;
  let size = 61, body: string[], thought: string[], height: number;
  do {
    c.font = font(size);
    body = wrap(c, line, width);
    c.font = font(size, serif, "italic");
    thought = wrap(c, question, width);
    height = (body.length + thought.length) * size * 1.19 + 27;
    if (height <= 486) break;
    size -= 1;
  } while (size > 38);
  const top = 1208 - height;
  const board = Math.min(344, (top - 371) / 1.55);
  const center = (top - 68) / 2;
  slip(c, wood, { glyph, cut }, mid, center, board, -6);
  label(c, name, mid, top - 102, font(112, serif, 500), ink, 900);
  label(c, sign, mid, top - 35, font(46, sans, 600), accent, 932);
  let y = top + size * 0.85;
  for (const row of body) {
    label(c, row, mid, y, font(size), ink, width);
    y += size * 1.19;
  }
  y += 27;
  for (const row of thought) {
    label(c, row, mid, y, font(size, serif, "italic"), accent, width);
    y += size * 1.19;
  }
  c.drawImage(knot, 66, 1267, 46, 46);
  label(c, address, 127, 1303, font(40, sans, 500), muted, 560, "left");
  label(c, date, W - 66, 1303, font(34, sans), muted, 303, "right");
  return new Promise((done, failed) => c.canvas.toBlob((blob) => (blob ? done(blob) : failed(new Error("no picture"))), "image/jpeg", 0.92));
}
