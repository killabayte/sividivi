import { $, clamp } from "../dom.ts";
import type { Coin } from "./book.ts";
import { animate, matrix, mix, px, translate } from "./motion.ts";

/** The two photographs of the table: one for upright screens, one for wide ones. */
export const upright = matchMedia("(orientation: portrait)");

const plate = $(".plate"), scene = $(".scene"), sky = $(".sky"), wood = $(".wood");
export const ritual = $("#ritual"), brush = $(".brush"), shade = $(".brush-shade");

/** An edge of the paper on the screen: its left end and its length. */
type Edge = [x: number, y: number, width: number];
/** Both edges were measured in the photographs. The third axis points up from the paper, so a coin or a page is lifted towards the eye. */
function camera(W: number, H: number, upper: Edge, lower: Edge, lift: number) {
  const [x0, y0, far] = upper, [x1, y1, near] = lower;
  const ratio = far / near, a = far / W, b = (x1 * ratio - x0) / H, e = (y1 * ratio - y0) / H, k = (1 - ratio) / H, q = k * 0.72;
  const m = [a, 0, 0, 0, b, e, k * W * 2, -k, -(x0 + far / 2) * q, -y0 * q - lift, q * W * 2 + 0.01, -q, x0, y0, 0, 1];
  /** Where on the paper a point of the screen lies. */
  const inverse = (x: number, y: number): [number, number] => {
    const v = (y - y0) / (e + y * k);
    return [(x * (1 - k * v) - x0 - b * v) / a, v];
  };
  return { W, H, m, inverse, upper, lower };
}
type Table = ReturnType<typeof camera> & { tall: boolean; sx: number; sy: number; tx: number; ty: number; tip: [number, number]; angle: number; cx: number; cy: number; d: number };
export let table: Table;

export function frame() {
  const width = scene.clientWidth, height = scene.clientHeight, tall = upright.matches;
  const W = tall ? 1000 : 1260, H = tall ? 1120 : 740;
  let sx, sy, tx, ty, top: Edge, bottom: Edge, tip: [number, number], angle;
  if (tall) {
    // A long phone gets more sky and more desk. The fur keeps its proportions, and both paws stay on the wood.
    sx = Math.max(width / 1024, Math.min(width / 918, height / 1510));
    sy = Math.min(sx, height / 1390);
    tx = (width - sx * 1024) * 0.36;
    const skyline = clamp(height * 0.252, 130 * sy, height - 1205 * sy);
    ty = skyline - 251 * sy;
    const desk = (height - (ty + 770 * sy)) / (766 * sy);
    sky.style.transform = `scaleY(${skyline / (251 * sy) + 0.001})`;
    wood.style.transform = `scaleY(${desk + 0.002})`;
    scene.style.setProperty("--intro-top", px(skyline * (width > 760 ? 0.71 : 0.6) + 3));
    top = [tx + sx * 162, ty + sy * 761, sx * 788];
    bottom = [tx - sx * 9, height - Math.max(38, 59 * sy), sx * 1004];
    tip = [tx + sx * 104, ty + sy * (770 + 34 * desk)];
    angle = 90 + (Math.atan((0.354 * sx) / (sy * desk)) * 180) / Math.PI;
  } else {
    sy = Math.max(height / 1024, Math.min((width / 1536) * 0.932, height / 932));
    sx = Math.max(width / 1536, sy * 0.9);
    tx = (width - 1536 * sx) * 0.31;
    ty = -Math.min(11 * sy, (sy * 1024 - height) * 0.14);
    const desk = (height - (ty + 557 * sy)) / (467 * sy);
    sky.style.transform = "";
    wood.style.transform = `scaleY(${desk})`;
    top = [tx + sx * 286, ty + sy * 539, sx * 1118];
    // A strip of wood stays for the footer. On a sideways phone its link stands in the left corner beside the paper.
    const low = height <= 520, clearance = low ? 0 : clamp(width * 0.0265, 38, 51), corner = low ? Math.max(0, 82 - tx - sx * 82) : 0;
    bottom = [tx + sx * 82 + corner, height - Math.max(clearance, 20 * sy * desk), sx * 1445 - corner];
    tip = [tx + 194 * sx, ty + sy * 554];
    angle = 90 + (Math.atan((0.502 * sx) / (sy * desk)) * 180) / Math.PI;
  }
  plate.style.transform = `${translate(tx, ty)} scale(${sx},${sy})`;
  table = {
    ...camera(W, H, top, bottom, (tall ? 0.59 : 0.725) * sy), tall, sx, sy, tx, ty, tip, angle,
    cx: W * (tall ? 0.72 : 0.73), cy: H * (tall ? 0.36 : 0.37), d: tall ? 148 : 108,
  };
  ritual.style.setProperty("--d", px(table.d));
  ritual.style.setProperty("--radius-z", px(table.d * 0.057));
  ritual.style.transform = matrix(table.m);
  brush.style.transform = handle(...tip, angle, 1);
  shade.style.transform = handle(tip[0] - 5 * sx, tip[1] + 6 * sy, angle + 1.6, 1);
}
/** The brush turns about its inked point. */
export const handle = (x: number, y: number, angle: number, size: number) => `${translate(x, y)} rotate(${angle}deg) scale(${table.sx * size})`;

/** Where the three coins lie before the first throw and after each of the six: a part of the width, of the height, and a turn. */
const layouts: [number, number, number][][] = [
  [[0.675, 0.269, -16], [0.802, 0.433, 14], [0.651, 0.607, 22]],
  [[0.641, 0.33, 33], [0.811, 0.284, -21], [0.749, 0.576, 11]],
  [[0.638, 0.524, -18], [0.723, 0.238, 23], [0.839, 0.494, 41]],
  [[0.628, 0.267, 55], [0.711, 0.558, 31], [0.818, 0.345, -21]],
  [[0.665, 0.49, -11], [0.738, 0.226, 42], [0.843, 0.53, -24]],
  [[0.642, 0.302, 20], [0.718, 0.572, -26], [0.823, 0.316, 16]],
  [[0.636, 0.534, -26], [0.704, 0.245, 17], [0.828, 0.491, 25]],
];
type Place = { x: number; y: number; turn: number; z: number };
function rest(thrown: number, i: number): Place {
  let [x, y, turn] = layouts[thrown]![i]!;
  const { W, H, cx, cy, tall } = table;
  if (tall) {
    x = 0.717 + (x - 0.73) * 1.23;
    y = 0.354 + (y - 0.427) * 0.92;
  }
  return { x: x * W - cx, y: y * H - cy, turn, z: 0 };
}
const tilt = (turn: number, roll: number, lean: number, z: number) => `translateZ(${px(z + table.d * 0.057)}) rotate(${turn}deg) rotateY(${roll}deg) rotateX(${lean}deg)`;

/** The rim of a coin and the four walls of its hole, so that it also has a side when it stands on edge. */
const facets = (count: number, wall: string) => Array.from({ length: count }, (_, i) => {
  const angle = (i * 360) / count, shadow = 0.28 - 0.23 * Math.cos(((angle - 55) * Math.PI) / 180);
  return `<i class="${wall}" style="--angle:${angle}deg;--shade:${shadow.toFixed(2)};--u:${((100 * i) / (count - 1)).toFixed(3)}%"></i>`;
}).join("");
const edge = facets(24, "rim") + facets(4, "rim hole");

export const coins = ([2, 3, 2] as Coin[]).map((side) => {
  const node = document.createElement("span");
  node.className = "coin";
  node.innerHTML = `<i class="shade"></i><span class="spin">${edge}<i class="face"></i><i class="tail face"></i></span>`;
  $(".coins").append(node);
  return { node, side, rotor: node.querySelector<HTMLElement>(".spin")!, shadow: node.querySelector<HTMLElement>(".shade")!, at: { x: 0, y: 0, turn: 0, z: 0 } };
});
type Piece = (typeof coins)[number];
export function place(coin: Piece, at: Place) {
  coin.at = at;
  coin.node.style.transform = translate(at.x, at.y);
  coin.rotor.style.transform = tilt(at.turn, coin.side === 3 ? 180 : 0, 0, at.z);
}
export function layCoins(thrown: number) {
  coins.forEach((coin, i) => {
    coin.node.classList.remove("moving");
    place(coin, rest(thrown, i));
  });
}

/** One coin flies to its place and turns over until the side that was drawn lies on top. */
export function spin(coin: Piece, i: number, side: Coin, thrown: number, duration: number) {
  const from = coin.at, to = rest(thrown, i), { d } = table, last = i === 2;
  const angle = coin.side === 3 ? 180 : 0, landing = side === 3 ? 900 : 720, drift = (i - 1) * d * 0.42;
  coin.side = side;
  coin.node.classList.add("moving");
  place(coin, to);
  animate(coin.node, [
    { transform: translate(from.x, from.y) },
    { transform: translate(mix(from.x, to.x, 0.53) + drift, mix(from.y, to.y, 0.53) - d * 0.35), offset: 0.36 },
    { transform: translate(to.x + drift * 0.14, to.y - 7), offset: 0.69 },
    { transform: translate(to.x - drift * 0.06, to.y + 3), offset: 0.84 },
    { transform: translate(to.x, to.y) },
  ], duration, "cubic-bezier(.27,.5,.5,1)");
  animate(coin.shadow, [
    { opacity: 0.55, transform: "translate(-4%,6%)" },
    { opacity: 0.1, transform: "translate(-63%,42%) scale(1.37)", offset: 0.33 },
    { opacity: 0.33, transform: "translate(-15%,14%) scale(1.09)", offset: 0.68 },
    { opacity: 0.58, transform: "translate(-4%,6%)" },
  ], duration);
  // The third coin takes longer to lie down than the others.
  return animate(coin.rotor, [
    { transform: tilt(from.turn, angle, 0, from.z) },
    { transform: tilt(to.turn - 114, mix(angle, landing, 0.48), 45, d * (1.2 + i * 0.26)), offset: 0.32 },
    { transform: tilt(to.turn - 52, mix(angle, landing, 0.83), 61, d * 0.81), offset: 0.55 },
    { transform: tilt(to.turn - 22, landing, last ? 78 : 13, d * (last ? 0.49 : 0.1)), offset: 0.69 },
    { transform: tilt(to.turn + 12, landing, last ? -46 : -9, d * (last ? 0.36 : 0.08)), offset: 0.8 },
    { transform: tilt(to.turn - 5, landing, last ? 28 : 3, d * (last ? 0.23 : 0.03)), offset: 0.89 },
    { transform: tilt(to.turn + 2, landing, last ? -14 : 0, last ? d * 0.12 : 0), offset: 0.95 },
    { transform: tilt(to.turn, landing, 0, 0) },
  ], duration, "linear");
}
/** The coins gather in the hand under the finger, and tumble there while it moves. */
export function hold(x: number, y: number, move: boolean) {
  const [u, v] = table.inverse(x, y), { cx, cy, d } = table;
  coins.forEach((coin, i) => {
    const shake = move ? (Math.random() - 0.5) * 0.24 : 0;
    coin.node.classList.toggle("moving", move);
    place(coin, { x: u - cx + (i - 1) * d * 0.28 + shake * d, y: v - cy + ((i % 2) - 0.5) * d * 0.28 - shake * d + i * 8, turn: i * 28 - 15 + shake * 150, z: i * d * 0.122 });
  });
}
/** They slide over the near edge, off the half of the paper that is about to fold. */
export const sweep = () => Promise.all(coins.map((coin, i) => {
  const { d, H } = table, { x, y } = coin.at, dx = (i - 1) * d * 0.33, dy = (i % 2) * d * 0.24, end = translate(dx + d * 0.7, H * 1.03 + dy);
  coin.node.classList.add("moving");
  coin.node.style.transform = end;
  return animate(coin.node, [{ transform: translate(x, y) }, { transform: translate(dx, H * 0.25 + dy), offset: 0.43 }, { transform: end }], 640, "cubic-bezier(.39,.02,.72,.68)");
}));
