import { $, clamp } from "../dom.ts";
import { wake } from "../output.ts";
import { changes, isYang, lineOf, toss, type Coin, type Line } from "./book.ts";
import { arrive, depart, prepare } from "./journey.ts";
import { animate, calm, delay, fade, mix } from "./motion.ts";
import { eat, pose } from "./panda.ts";
import { play, rattle, release } from "./sound.ts";
import { brush, coins, frame, handle, hold, layCoins, ritual, shade, spin, sweep, table } from "./table.ts";

type Phase = "ready" | "held" | "flying" | "last" | "closing" | "closed" | "opening" | "answer";
/** What the page needs to say. `asked` is true while the sixth line is open and two signs are possible. */
export const state: { phase: Phase; thrown: Coin[][]; asked: boolean } = { phase: "ready", thrown: [], asked: false };
export const lines = (): Line[] => state.thrown.map(lineOf);

type Told = {
  /** The page writes its words again. */
  say(): void;
  landed(index: number): void;
  folded(): void;
  opened(): void;
  /** The text of the answer stands on its paper. */
  written(): Promise<unknown>;
};
let told: Told;

const cast = $("#throw"), unfold = $("#unfold"), leaf = $("#leaf"), casting = $(".casting"), captions = $(".captions");
const trigram = $("#trigram"), hint = $("#hint"), sum = $(".sum"), source = $("#source"), print = $("#print");

/** Two halves of a stroke let the banks of the same ink part or join. */
export function makeLine(index: number, line?: Line, changed = false) {
  const node = document.createElement("div"), half = '<i class="stroke"><i class="mark"></i><i class="sheen"></i></i>';
  node.className = "line";
  node.style.setProperty("--stroke", ["0%", "27.7%", "52.5%", "77%", "100%", "27.7%"][index]!);
  node.style.setProperty("--slant", `${slants[index]}deg`);
  node.innerHTML = `<div class="flow">${half}${half}</div>`;
  if (line) shape(node, line, changed);
  return node;
}
const slants = [-1, 0.3, -0.5, 0.75, -0.3, 0.55];
function shape(node: Element, line: Line, changed = false) {
  node.classList.toggle("wet", changes(line));
  node.classList.toggle("broken", (changed && changes(line)) === isYang(line));
}
const strokes = slants.map((_, i) => {
  const line = makeLine(i);
  line.classList.add("pending", "fresh");
  source.append(line);
  return line;
});

/** The table stands still during a throw, so the places of the lines are read once per size and never in the middle of a movement. */
let paths: DOMRect[] = [];
function measure() {
  if (state.phase === "answer") return;
  frame();
  if (state.phase === "ready" || state.phase === "held") layCoins(state.thrown.length);
  paths = strokes.map((line) => line.getBoundingClientRect());
}

// A throw: the coins follow the hand and fly when it lets go.
let hand: { id: number; x: number; y: number; since: number } | undefined;
cast.onpointerdown = (event) => {
  if (state.phase !== "ready" || event.button !== 0 || !event.isPrimary) return;
  state.phase = "held";
  hand = { id: event.pointerId, x: event.clientX, y: event.clientY, since: performance.now() };
  cast.setPointerCapture(event.pointerId);
  // A mouse may already sound when it is pressed, a finger only when it lets go.
  if (event.pointerType === "mouse") wake();
  if (!calm.matches) hold(hand.x, hand.y, false);
  rattle();
};
cast.onpointermove = (event) => {
  if (state.phase !== "held" || hand?.id !== event.pointerId || Math.hypot(event.clientX - hand.x, event.clientY - hand.y) < 4) return;
  hand.x = event.clientX;
  hand.y = event.clientY;
  if (!calm.matches) hold(hand.x, hand.y, true);
  rattle();
};
cast.onpointerup = (event) => {
  if (state.phase !== "held" || hand?.id !== event.pointerId) return;
  const wait = clamp(125 - (performance.now() - hand.since), 0, 125);
  hand = undefined;
  release();
  delay(wait).then(launch);
};
cast.onpointercancel = cast.onlostpointercapture = () => {
  if (state.phase !== "held" || !hand) return;
  hand = undefined;
  release();
  layCoins(state.thrown.length);
  state.phase = "ready";
};
function throwByKey() {
  if (state.phase !== "ready") return;
  state.phase = "held";
  const box = $(".coins").getBoundingClientRect();
  if (!calm.matches) hold(box.left + box.width / 2, box.top + box.height / 2, false);
  rattle();
  delay(135).then(() => {
    release();
    launch();
  });
}
/** A click without a pointer comes from the keyboard or from a screen reader. */
cast.onclick = (event) => {
  if (!event.detail) throwByKey();
};

const ripples = [...document.querySelectorAll(".ripples i")];
function wave() {
  play("drop");
  ripples.forEach((ring, i) => animate(ring, [
    { transform: "scale(.06)", opacity: 0 }, { transform: "scale(.32)", opacity: 0.94, offset: 0.21 }, { transform: "scale(1.05)", opacity: 0 },
  ], 1760, "ease-out", { delay: i * 165 }));
}

let painting: Promise<unknown> = Promise.resolve();
async function launch() {
  if (state.phase !== "held") return;
  state.phase = "flying";
  // The sides are drawn at this moment and not before.
  const fallen = toss(), index = state.thrown.length;
  cast.setAttribute("aria-disabled", "true");
  if (index < 5) pose("watch");
  const time = index ? 615 : 1230;
  const flight = coins.map((coin, i) => spin(coin, i, fallen[i]!, index + 1, time * [0.77, 0.84, 1][i]!));
  delay(time * 0.62).then(() => play("land"));
  await Promise.all(flight);
  for (const { node } of coins) node.classList.remove("moving");
  wave();
  state.thrown.push(fallen);
  state.phase = index < 5 ? "ready" : "last";
  if (index === 4) {
    pose("lean");
    state.asked = true;
    fade(hint, 0, 1, 320);
  }
  if (index < 5) cast.setAttribute("aria-disabled", "false");
  told.landed(index);
  told.say();
  for (const old of sum.getAnimations()) old.cancel();
  sum.textContent = `${fallen.join(" + ")} = ${lineOf(fallen)}`;
  animate(sum, [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }], index ? 1320 : 1940);
  if (calm.matches) sum.style.opacity = "1";
  painting = painting.then(() => draw(index));
  if (index < 5) return;
  await painting;
  await fold();
}

/** The brush dips to the paper, writes the line and goes home. Its raised handle casts a longer and softer shadow, and both meet at the inked point. */
async function draw(index: number) {
  const line = strokes[index]!, value = lineOf(state.thrown[index]!), wet = changes(value), broken = !isYang(value);
  const duration = index ? 1010 : 505, box = paths[index]!, home = brush.style.transform, homeShade = shade.style.transform, { tall, sy } = table;
  // On a phone the hand writes from the left, so the sum and the next throw stay in sight.
  const direction = tall ? 124 : 72, lean = (p: number) => direction + p * (tall ? 21 : -8);
  const at = (p: number, lift: number, angle: number, shadow: boolean) => {
    const x = box.left + box.width * p, y = box.top + box.height / 2 + box.width * (p - 0.5) * Math.sin((slants[index]! * Math.PI) / 180) * 0.68, z = lift * sy;
    return shadow ? handle(x - z * 0.35, y + z * 0.25, angle + (tall ? 7 : 13), 0.92) : handle(x, y - z, angle, lift ? 1.13 : 1.04);
  };
  type Step = [p: number | undefined, lift: number, angle: number, offset: number];
  const move = (steps: Step[], ms: number, easing: string) => {
    const way = (shadow: boolean) => steps.map(([p, lift, angle, offset]) => ({
      transform: p === undefined ? (shadow ? homeShade : home) : at(p, lift, angle, shadow), offset,
      opacity: shadow ? (p === undefined ? 0.51 : lift ? 0.11 : 0.22) : 1,
    }));
    return Promise.all([animate(brush, way(false), ms, easing), animate(shade, way(true), ms, easing)]);
  };
  if (index === 5) {
    state.asked = false;
    told.say();
  }
  if ((index === 0 || index === 2) && state.thrown.length === index + 1) pose("look");
  shape(line, value);
  await move([[undefined, 0, 0, 0], [-0.07, 67, direction + (tall ? 7 : 22), 0.58], [0.016, 0, direction, 1]], duration * 0.29, "ease-in-out");
  play("brush");
  line.classList.remove("pending");
  // The bristles leave the paper between the halves of a broken line.
  const stops = broken ? [[0, 0], [0.42, 0.39], [0.5, 0.49], [0.58, 0.59], [1, 1]] : [[0, 0], [0.31, 0.27], [0.78, 0.74], [1, 1]];
  animate(line, stops.map(([p, offset]) => ({ clipPath: `inset(0 ${100 - p! * 100}% 0 0)`, offset })), duration * 0.47, "linear");
  await move(stops.map(([p, offset], i) => [Math.max(0.016, p!), broken && i === 2 ? 18 : 0, lean(p!), offset!]), duration * 0.47, "linear");
  if (!wet) {
    const dry = (part: string, from: number, to: number) => [...line.querySelectorAll(part)].map((node) => animate(node, [{ opacity: from }, { opacity: to }], 850));
    void Promise.all([...dry(".mark", 1, 0.71), ...dry(".sheen", 0.9, 0)]).then(() => line.classList.remove("fresh"));
  }
  if (index === 2) fade(trigram, 0, 1, 450);
  await move([[1, 0, lean(1), 0], [1.02, 52, lean(0.65), 0.24], [undefined, 0, 0, 1]], duration * 0.24, "ease-in-out");
  if (index === 0 && state.thrown.length === 1) pose("watch");
}

// The right half of the paper turns over the left one and back. The wet ink leaves its print on the way.
const turning = [leaf, $(".turn-shadow"), $(".paper-shadow"), $(".impression"), $(".right .leaf-contact")];
/** Nothing here is ever quite invisible, so the browser keeps every layer painted. */
const faint = 0.004;
let printed = false;
function turned(progress: number) {
  const angle = (1 - progress) * Math.PI, height = Math.sin(angle);
  return [
    { transform: `translateZ(${1 + 2 * (1 - progress)}px) rotateY(${180 * progress - 180}deg)` },
    { opacity: Math.max(faint, 0.77 * height) },
    { transform: `translateZ(1px) scaleX(${Math.cos(angle) - height * 0.48}) skewY(${height * 7}deg)`, opacity: Math.max(faint, 0.32 * height) },
    { opacity: printed ? clamp((progress - 0.44) * 12, faint, 1) : faint },
    { opacity: clamp((progress - 0.86) * 5.15, faint, 0.72) },
  ];
}
const turn = (progress: number) => turned(progress).forEach((style, i) => Object.assign(turning[i]!.style, style));
async function turnTo(from: number, to: number) {
  turn(to);
  if (calm.matches) return;
  const steps = Array.from({ length: 37 }, (_, i) => turned(mix(from, to, i / 36)));
  await Promise.all(turning.map((part, i) => animate(part, steps.map((step) => step[i]!), Math.max(200, 920 * Math.abs(to - from)))));
}
async function fold() {
  pose("look");
  const all = lines();
  if (all.some(changes)) print.replaceChildren(...all.map((line, i) => makeLine(i, line)));
  await delay(240);
  if (!calm.matches) play("rattle");
  await Promise.all([sweep(), fade(cast, 1, 0, 300), fade(trigram, 1, 0, 330)]);
  casting.hidden = true;
  ritual.classList.add("folding");
  play("paper");
  state.phase = "closing";
  told.say();
  await turnTo(1, 0);
  ritual.classList.add("closed");
  printed = true;
  turn(0);
  unfold.hidden = false;
  state.phase = "closed";
  told.folded();
  unfold.focus({ preventScroll: true });
  fade(unfold, 0, 1, 350);
}

let pull: { id: number; from: number; amount: number; queued: boolean } | undefined;
/** How far the page has turned when its corner was pulled over this part of the way. */
const opened = (amount: number) => Math.acos(1 - 2 * amount) / Math.PI;
unfold.onpointerdown = (event) => {
  if (state.phase !== "closed" || event.button !== 0 || !event.isPrimary) return;
  unfold.setPointerCapture(event.pointerId);
  pull = { id: event.pointerId, from: event.clientX, amount: 0, queued: false };
};
unfold.onpointermove = (event) => {
  if (pull?.id !== event.pointerId || calm.matches) return;
  pull.amount = clamp((event.clientX - pull.from) / table.lower[2], 0, 0.99);
  if (pull.queued) return;
  const mine = pull;
  mine.queued = true;
  // Several moves can come between two frames.
  requestAnimationFrame(() => {
    if (pull !== mine) return;
    mine.queued = false;
    const amount = mine.amount < 0.015 ? 0 : mine.amount;
    unfold.style.opacity = String(Math.max(faint, 1 - amount * 6));
    turn(opened(amount));
  });
};
unfold.onpointerup = (event) => {
  if (pull?.id !== event.pointerId) return;
  const { amount } = pull;
  pull = undefined;
  openPaper(opened(amount));
};
unfold.onpointercancel = unfold.onlostpointercapture = (event) => {
  if (pull?.id !== event.pointerId) return;
  pull = undefined;
  turn(0);
  unfold.style.opacity = "1";
};
unfold.onclick = () => openPaper(0);

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || (event.target as Element).closest("dialog, details, a, select, input, header, footer")) return;
  const { phase } = state, opens = phase === "closed" && ["Enter", " ", "ArrowRight"].includes(event.key);
  if (!opens && !(phase === "ready" && event.key === "Enter")) return;
  event.preventDefault();
  if (event.repeat) return;
  wake();
  if (opens) openPaper(0);
  else throwByKey();
});

/** On the print the wet lines join in the middle or part, in the shape a drop takes. */
async function runInk() {
  await Promise.all([...print.querySelectorAll(".line.wet")].flatMap((line, order) => {
    const closing = line.classList.contains("broken");
    line.classList.toggle("broken", !closing);
    return [...line.querySelectorAll(".stroke")].map((side, i) => {
      const clip = (width: number) => {
        const middle = i ? 50 + width : 50 - width, rim = i ? 100 : 0, bend = Math.sin((Math.max(0, width) / 8) * Math.PI) * (i ? 3 : -3);
        const bank: [number, number][] = [[rim, 0], [middle - 0.45, 0], [middle, 24], [middle + bend * 0.55, 37], [middle + bend, 56], [middle + bend * 0.32, 67], [middle + 0.25, 81], [middle - 0.3, 100], [rim, 100]];
        return `polygon(${bank.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
      };
      const widths = [-0.65, 0.4, 1.3, 3.8, 6.6, 8];
      return animate(side, (closing ? widths.reverse() : widths).map((width) => ({ clipPath: clip(width) })), 1120, "cubic-bezier(.58,.04,.32,1)", { delay: order * 82, fill: "backwards" });
    });
  }));
}
async function openPaper(from: number) {
  if (state.phase !== "closed") return;
  state.phase = "opening";
  pull = undefined;
  document.body.classList.add("still-water");
  fade($(".intro p"), 1, 0, 350);
  play("paper");
  unfold.inert = true;
  fade(unfold, Number(unfold.style.opacity), 0, 125);
  ritual.classList.remove("closed");
  await turnTo(from, 1);
  unfold.hidden = true;
  const old = getComputedStyle(source).transform;
  ritual.classList.replace("folding", "revealing");
  for (const sign of [source, print]) animate(sign, [{ transform: old }, { transform: getComputedStyle(sign).transform }], 470);
  captions.style.opacity = "0";
  await delay(410);
  await runInk();
  await fade(captions, 0, 1, 430);
  told.opened();
  await Promise.all([told.written(), delay(880)]);
  await depart();
  finish();
  $("#answer-title").focus({ preventScroll: true });
}
/** The scene of the coins is over: the page is the open book and scrolls. */
function finish() {
  state.phase = "answer";
  ritual.hidden = true;
  document.body.classList.add("finished", "still-water");
  arrive();
  told.say();
  eat();
}

/** `thrown` is a whole cast that was kept, or nothing. */
export function begin(thrown: Coin[][], page: Told) {
  told = page;
  addEventListener("resize", measure);
  addEventListener("resize", () => state.phase !== "answer" && prepare());
  if (thrown.length) {
    state.thrown = thrown;
    finish();
  } else measure();
}
