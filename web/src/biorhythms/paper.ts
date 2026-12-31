import { $, all, clamp, move, path } from "../dom.ts";
import { dateOf, height as rhythm, latest, names, total, waves } from "./waves.ts";

/** From here on the machine spans the window, see style.css. */
export const desktop = matchMedia("(min-width: 900px)");
export const chart = $<SVGSVGElement>("#chart"), sheet = $("#paper"), road = $("#road"), carriage = $("#carriage");
export const points = all<SVGGraphicsElement>("#points > *"), month = $("#month"), mesh = $("#mesh"), pointer = $("#pointer");
const curves = all("#waves path"), leaders = all("#leaders path"), strip = $("#window"), scale = $("#scale");
const mean = $("#mean"), charge = $("#charge"), ground = $("#ground"), walker = $("#walker"), spot = $("#spot");

/** In pixels: the paper, the second sheet, the line of today, one day, the middle of the waves, the tips of the pens, what the time lapse prints. */
export const size = { width: 0, height: 0, road: 0, mid: 0, step: 0, zero: 0, nib: 0, roll: 0 };
let amplitude = 0, halfDays = 0, margin = 0, labelLimit = 0, bottom = 0, range = 0;
let born: number | undefined, today = 0;
/** What the first screen shows, before anybody says when they were born. */
const demo = 13827;

/** Measures the paper and draws everything on it anew. */
export function layout(birth: number | undefined, now: number, age = demo) {
  [born, today] = [birth, now];
  const width = chart.clientWidth, height = chart.clientHeight, active = born !== undefined, wide = desktop.matches;
  if (!width || !height) return;
  const mid = width / 2;
  // Pens and feed holes keep their size on a desk. A longer roll shows more days.
  halfDays = wide ? clamp(Math.round(mid / (14.5 + width * 0.0045)), 19, active ? 38 : 24) : 16;
  const step = mid / halfDays;
  margin = halfDays + 20;
  labelLimit = wide ? halfDays - 27 / step : 14.35;
  const inset = !active ? 8 : wide ? clamp(height * 0.16, 23, 33) : Math.max(22, width * 0.064);
  const nib = (carriage.clientWidth * 404) / 362 - chart.parentElement!.offsetTop - sheet.offsetTop - 2;
  const zero = (height + nib - inset) / 2;
  Object.assign(size, { width, height, road: road.clientHeight, mid, step, zero, nib, roll: 2.6 * height });
  amplitude = (height - inset - nib) * 0.456;
  chart.style.setProperty("--weight", (wide ? clamp(step * 0.135, 2.4, 3.35) : clamp(width * 0.0052, 2, 3)) + "px");

  const pitch = step * 4, divisions = wide ? Math.max(8, Math.round(pitch / 10)) : width < 400 ? 4 : 8;
  const grid = $("#grid"), [fine, coarse] = grid.children as unknown as [Element, Element], [slot] = $("#slot").children as unknown as [Element];
  let squares = "";
  for (let n = 1; n < divisions; n++) squares += `M0 ${(pitch * n) / divisions}h${pitch}M${(pitch * n) / divisions} 0v${pitch}`;
  const measure = (box: Element, w: number, h: number) => {
    box.setAttribute("width", String(w));
    box.setAttribute("height", String(h));
  };
  measure(grid, pitch, pitch);
  path(fine, squares);
  path(coarse, `M0 ${pitch}V0H${pitch}`);
  measure(mesh.firstElementChild!, width + 2 * pitch, height + 2 * pitch);
  measure(slot, width, height);
  slot.setAttribute("y", String(nib - carriage.clientWidth * 0.085));
  path($("#axis"), `M0 ${zero}H${width}`);
  path($("#line"), `M${mid - 0.8} 0h1.6v${height - inset + 1}h3.8l-4.6 5-4.6 -5h3.8Z`);

  // Each line is drawn once and one whole wave too long, so the strip goes any distance by the remainder of its wave.
  names.forEach((wave, i) => {
    let d = "";
    for (let t = -halfDays - 1; t <= waves[wave] + halfDays + 1; t += 0.125) {
      // The nib trembles, always in the same way.
      const y = zero - amplitude * rhythm(wave, t) + 0.22 * Math.sin(211 * t) + 0.13 * Math.sin(57 * t);
      d += (d ? "L" : "M") + (mid + t * step).toFixed(2) + " " + y.toFixed(2);
    }
    path(curves[i]!, d);
  });
  pointer.style.opacity = scale.style.opacity = active ? "1" : "0";
  carriage.style.transform = active || wide ? "none" : "translateX(83%)";
  if (active) pave();
  anchor = NaN;
  ink(age);
}

const level = (percent: number) => bottom - (range * percent) / 100;
/** The second sheet: its squares and its scale from 0 to 100. */
function pave() {
  const { width, step, mid } = size;
  bottom = size.road - 11;
  // On a desk the companion sits in the corner like a sticker and the scale takes the whole sheet. On a phone it stands on the line.
  range = bottom - (desktop.matches ? 32 : walker.clientHeight * 0.94);
  ground.firstElementChild!.setAttribute("width", String(width + 8 * step));
  ground.firstElementChild!.setAttribute("height", String(bottom + 12 + 8 * step));
  path($("#meridian"), `M${mid} 0V${bottom + 7}`);
  // How full the day is: the ink under the line is stronger the higher it stands.
  path($("#levels"), [0, 50, 100].map((n) => `M0 ${level(n)}H${width}`).join(""));
  $("#full").setAttribute("y1", String(level(100)));
  $("#full").setAttribute("y2", String(bottom));
  let marks = "";
  for (let n = 0; n <= 100; n += 10) {
    const long = n % 50 === 0;
    marks += `<path stroke="#716857" d="M0 ${level(n)}h${long ? 9 : 5}"/>`;
    if (long) marks += `<text x="12" y="${level(n) + 4}">${n}</text>`;
  }
  $("#ruler").innerHTML = marks;
}

/** One day of the road, as a cubic curve that goes through the rounded numbers and bends softly at each. */
type Span = [number, number, number, number];
const at = ([a, b, c, d]: Span, t: number) => {
  const u = 1 - t;
  return a * u * u * u + 3 * b * u * u * t + 3 * c * u * t * t + d * t * t * t;
};
const spans: Span[] = [], labels: { n: number; label: SVGTextElement }[] = [];
/** The road and the dates are drawn around this day, with 20 more on each side of what one sees. */
let anchor = NaN;
function refill(age: number) {
  anchor = Math.round(age);
  labels.length = spans.length = 0;
  scale.replaceChildren();
  if (born === undefined) return;
  const { mid, step, height } = size;
  // One more day before and two after give the ends their bend.
  const stops = Array.from({ length: 2 * margin + 4 }, (_, i) => level(total(anchor + i - margin - 1)));
  let d = "";
  for (let n = -margin; n <= margin; n++) {
    const day = born + anchor + n, x = mid + n * step;
    if (day >= born && day <= latest && (day - today) % 7 === 0) {
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text"), [, monthOf, dayOf] = dateOf(day).split("-").slice(-3);
      label.setAttribute("x", String(x));
      label.setAttribute("y", String(height - 3));
      label.textContent = `${dayOf}.${monthOf}`;
      labels.push({ n, label });
      scale.append(label);
    }
    const [before, a, b, after] = stops.slice(n + margin, n + margin + 4) as Span;
    const span: Span = [a, a + (b - before) / 6, b - (after - a) / 6, b];
    spans.push(span);
    const point = (part: number, y: number) => `${(x + part * step).toFixed(2)} ${y.toFixed(2)}`;
    d += `${d ? "" : "M" + point(0, a)}C${point(1 / 3, span[1])} ${point(2 / 3, span[2])} ${point(1, b)}`;
  }
  path(mean, d);
  path(charge, `${d}V${bottom}H${mid - margin * step}Z`);
}

/** Moves the strip to this many days after the birth. A part of a day is fine: the finger is between two of them. */
export function ink(age: number) {
  const { mid, step, zero } = size;
  if (Number.isNaN(anchor) || Math.abs(age - anchor) >= 20) refill(age);
  names.forEach((wave, i) => move(curves[i]!, -(age % waves[wave]) * step));
  const offset = age - anchor, square = 4 * step;
  move(strip, -offset * step);
  if (born !== undefined) {
    move(mean, -offset * step);
    move(charge, -offset * step);
    move(ground, -(age % 4) * step, (bottom % square) - square);
    const now = at(spans[Math.floor(offset) + margin]!, age % 1);
    walker.style.transform = desktop.matches ? "" : `translateY(${now}px)`;
    move(spot, mid, now);
  }
  for (const { n, label } of labels) {
    const seen = String(clamp((labelLimit - Math.abs(n - offset)) * 3, 0, 1));
    if (label.style.opacity !== seen) label.style.opacity = seen;
  }
  move(mesh, -(age % 4) * step, (zero % square) - square);

  // Signs that would cover each other step aside.
  const y = names.map((wave) => zero - amplitude * rhythm(wave, age)) as [number, number, number];
  const near = (a: number, b: number) => clamp((15 - Math.abs(a - b)) / 6, 0, 1);
  [-13 * Math.max(near(y[0], y[1]), near(y[0], y[2])), 13 * near(y[1], y[2]), 0].forEach((aside, i) => {
    move(points[i]!, mid + aside, y[i]);
    leaders[i]!.setAttribute("transform", `translate(${mid} ${y[i]}) scale(${aside} 1)`);
  });
}
