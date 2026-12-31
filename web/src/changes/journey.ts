import { $ } from "../dom.ts";
import { animate, calm, fade, matrix, mix, px, translate } from "./motion.ts";
import { table } from "./table.ts";

/** The way from the table up to the open book. Only the bare paper, the panda and the bank move, between the last print and the answer that already stands on its place. */
const answer = $("#answer"), booklet = $(".booklet"), glide = $(".glide"), stock = $(".travelling-paper"), shore = $(".shore"), bank = $(".bank"), mist = $(".passing-mist");
const heading = $(".intro"), view = $(".reading-view");

/** The two edges of the sheet stay parallel while the view rises. */
function exposure(width: number, height: number, [x, y, w]: number[], [l, b, v]: number[]) {
  const k = w! / v!;
  return matrix([w! / width, 0, 0, 0, (l! * k - x!) / height, (b! * k - y!) / height, 0, (k - 1) / height, 0, 0, 1, 0, x!, y!, 0, 1]);
}
let shots: { node: HTMLElement; frames: Keyframe[] }[] | undefined, gone = false;
/** Measured long before the way begins, so its first frame has nothing left to count. */
export function prepare() {
  const target = answer.getBoundingClientRect();
  // Under way nothing is laid back to the beginning.
  if (gone || calm.matches || !target.width || !target.height) return;
  const { tall, tx, ty, sx, sy, upper, lower } = table, { left, top, width } = target;
  const height = Math.min(target.height, Math.max(innerHeight * 1.14, width * 0.49)), end = [[left, top, width], [left, top + height, width]];
  const w = stock.offsetWidth, h = stock.offsetHeight;
  const paper = Array.from({ length: 25 }, (_, i) => {
    const [far, near] = [upper, lower].map((edge, j) => edge.map((n, k) => mix(n, end[j]![k]!, i / 24)));
    return { transform: exposure(w, h, far!, near!) };
  });
  const across = shore.offsetWidth, deep = shore.offsetHeight;
  // Where the panda sits in the photograph of the table and in the narrow one above the book.
  const [hostX, hostY, hostW, hostH] = tall ? [16, 215, 766, 619] : [104, 0, 944, 598];
  const [partX, partY, partW, partH] = tall ? [3 / 960, 81 / 482, 533 / 960, 398 / 482] : [431 / 1860, 0, 305 / 1860, 1];
  const kx = (hostW! * sx) / (across * partW!), ky = (hostH! * sy) / (deep * partH!);
  const waterline = ty + sy * (tall ? 697 : 492);
  shots = [
    { node: stock, frames: paper },
    { node: shore, frames: [{ transform: `${translate(tx + sx * hostX! - partX! * across * kx, ty + sy * hostY! - partY! * deep * ky)} scale(${kx},${ky})` }, { transform: "translate(0px,0px) scale(1,1)" }] },
    { node: bank, frames: [{ transform: `scale(${Math.min(kx, 1.35)},${waterline / (deep * (tall ? 378 / 482 : 154 / 193))})` }, { transform: "scale(1,1)" }] },
  ];
  mist.style.height = px(upper[1] * 1.18);
  for (const { node, frames } of shots) node.style.transform = String(frames[0]!.transform);
}
export async function depart() {
  if (!shots) prepare();
  gone = true;
  if (calm.matches || !shots) return;
  // Mist drifts by behind the paper, and the panda changes its place while it is dense.
  const drift = animate(mist, [
    { opacity: 0, transform: "translate(13%,-1%)" },
    { opacity: 1, transform: "translate(1%,0)", offset: 0.31 },
    { opacity: 1, transform: "translate(-1%,-1%)", offset: 0.46 },
    { opacity: 0.55, transform: "translate(-5%,-15%)", offset: 0.68 },
    { opacity: 0, transform: "translate(-10%,-40%)" },
  ], 1320, "linear");
  await Promise.all([
    fade(heading, 1, 0, 310), fade($(".captions"), 1, 0, 325), fade($("#source"), 1, 0, 400), fade($("#print"), 1, 0, 400),
    fade($(".tools"), 1, 0, 390), fade(glide, 0.004, 1, 440),
  ]);
  $(".table-layer").style.opacity = "0";
  await fade(view, 0.004, 1, 130);
  await Promise.all([drift, ...shots.map(({ node, frames }) => {
    node.style.transform = String(frames.at(-1)!.transform);
    return animate(node, frames, 1190, "cubic-bezier(.36,.03,.19,1)");
  })]);
}
/** The answer becomes a page like any other. */
export function arrive() {
  shore.style.transform = bank.style.transform = heading.style.opacity = "";
  view.removeAttribute("aria-hidden");
  view.style.opacity = "1";
  booklet.inert = false;
  booklet.style.willChange = "auto";
  if (!shots) glide.hidden = true;
  else {
    animate(heading, [{ opacity: 0 }, { opacity: 1 }], 460);
    animate(booklet, [{ opacity: 0.004 }, { opacity: 1 }], 510);
    fade(glide, 1, 0, 530).then(() => (glide.hidden = true));
  }
}
