import { $, all, clamp, move, path } from "../dom.ts";
import { carriage, chart, desktop, mesh, month, pointer, points, sheet, size } from "./paper.ts";
import { height, names } from "./waves.ts";

/** Before the first reading of a day the machine draws the whole life up to today and works out the sum in front of one's eyes. */
const length = 5400;
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

const stock = $(".stock"), trail = $("#trail"), years = $("#years"), reel = $("#years div"), prints = all("#prints svg"), plotter = $(".plotter");
const feed = $("#feed"), slip = $("#form"), work = $("#work"), land = $("#land"), reading = $("#reading"), walker = $("#walker");
const boxes = all(".box"), numbers = all(".box b span"), sum = all(".equation i, .answer");
let frame = 0, deadline: ReturnType<typeof setTimeout> | undefined, after = () => {};

/** Any touch ends it, and so does whatever changes the page. */
export function finish() {
  if (!frame) return;
  clearTimeout(deadline);
  cancelAnimationFrame(frame);
  frame = 0;
  document.body.classList.remove("running");
  walker.classList.remove("waking");
  reading.inert = false;
  years.hidden = work.hidden = true;
  carriage.style.transform = "none";
  stock.style.transform = "";
  move(month, 0);
  pointer.style.opacity = "1";
  reel.replaceChildren();
  for (const part of [reading, land, slip, work, work.firstElementChild as HTMLElement, ...sum, ...numbers]) part.style.transform = part.style.opacity = "";
  after();
}
document.addEventListener("pointerdown", finish, true);
document.addEventListener("keydown", finish, true);
calm.addEventListener("change", finish);

/** `age` in days, `name` of the day that many days after the birth, `done` puts the paper where it belongs. */
export function open(age: number, name: (age: number) => string, done: () => void) {
  if (calm.matches || !size.width) return;
  after = done;
  const { width, height: tall, mid, step, zero, nib, roll } = size;
  const count = clamp(Math.ceil(age / 3), 1, 14), stops: number[] = [];
  for (let i = 0; i <= count; i++) {
    const then = Math.round((age * i) / count), stamp = document.createElement("span");
    stops.push(names.reduce((all, wave) => all + height(wave, then), 0) / 3);
    stamp.textContent = name(then);
    reel.append(stamp);
  }
  const stamps = [...reel.children] as HTMLElement[];
  /** The carriage follows the overall rhythm of these days. */
  const sweep = (t: number) => {
    const i = Math.min(Math.floor(t * count), count - 1), part = t * count - i, a = stops[i]!, b = stops[i + 1]!;
    return width * 0.37 * (a + (b - a) * part * part * (3 - 2 * part));
  };
  // The three nibs ride on one carriage. The strip shows just as much ink as they have laid down.
  const pitch = carriage.clientWidth * 0.17;
  [...trail.children].forEach((stroke, i) => {
    let d = "";
    for (let j = 0; j <= 360; j++) d += `${j ? "L" : "M"}${(mid + sweep(j / 360) + pitch * (i - 1)).toFixed(2)} ${(nib - (i === 1 ? 0 : pitch * 0.5) - (roll * j) / 360).toFixed(2)}`;
    path(stroke, d);
  });

  years.hidden = work.hidden = false;
  reading.inert = true;
  document.body.classList.add("running");
  const center = plotter.clientWidth / 2, hole = desktop.matches ? -stock.offsetTop : center * 0.088;
  const edge = feed.offsetTop, top = sheet.offsetTop + chart.parentElement!.offsetTop;
  // The signs fall from the paper into the boxes of the sum.
  const flights = prints.map((sign, i) => {
    const box = boxes[i]!.lastElementChild as HTMLElement, { e, f } = points[i]!.transform.baseVal.getItem(0).matrix;
    return { sign, x: center + e - mid, y: top + f, toX: feed.offsetLeft + box.offsetLeft + box.offsetWidth / 2, toY: edge + box.offsetTop + box.offsetHeight / 2 };
  });

  const start = performance.now();
  deadline = setTimeout(finish, length);
  const draw = (now: number) => {
    const ms = now - start;
    if (ms >= length) return finish();
    const phase = (from: number, long: number) => {
      const t = clamp((ms - from) / long, 0, 1);
      return t * t * (3 - 2 * t);
    };
    const t = clamp(ms / 2400, 0, 1), way = (roll + tall) * (t - Math.sin(2 * Math.PI * t) / (2 * Math.PI));
    const progress = Math.min(1, way / roll), rest = roll + tall - way;
    carriage.style.transform = `translateX(${sweep(progress) * Math.min(1, rest / tall)}px)`;
    stock.style.transform = `translateY(${hole - (rest % hole)}px)`;
    move(trail, 0, way);
    move(month, 0, -rest);
    move(mesh, -(age % 4) * step, ((zero - rest) % (4 * step)) - 4 * step);
    pointer.style.opacity = String(clamp(1 - rest / 45, 0, 1));
    reel.style.transform = `translateY(${(1 - progress * count) * 1.5}em)`;
    reel.style.opacity = String(1 - phase(2120, 270));
    stamps.forEach((stamp, i) => (stamp.style.opacity = String(Math.max(0, 1 - Math.abs(i - progress * count)))));

    slip.style.transform = `translateY(${100 * (phase(2400, 360) - 1)}%)`;
    work.style.opacity = String(phase(2500, 180) * (1 - phase(3590, 210)));
    (work.firstElementChild as HTMLElement).style.transform = `translateY(${100 * (1 - phase(2490, 400) - phase(3520, 280))}%)`;
    flights.forEach(({ sign, x, y, toX, toY }, i) => {
      const drop = phase(2480 + 145 * i, 480), into = phase(2920 + 145 * i, 355), print = phase(3210 + 145 * i, 160);
      sign.style.opacity = String(phase(2400, 80) * (1 - print));
      sign.style.transform = `translate(${x + (center - x) * drop + (toX - center) * into}px,${y + (edge - y) * drop + (toY - edge) * into}px)`;
      numbers[i]!.style.opacity = String(print);
    });
    const strike = phase(3800, 230);
    for (const part of sum) {
      part.style.opacity = String(strike);
      part.style.transform = `scale(${1.65 - 0.71 * strike + 0.06 * phase(4030, 135)})`;
    }
    land.style.opacity = String(phase(4200, 60));
    land.style.transform = `translateY(${(phase(4200, 720) - 1) * 100}%)`;
    walker.classList.toggle("waking", ms >= 4750);
    reading.style.opacity = String(phase(5000, 400));
    frame = requestAnimationFrame(draw);
  };
  draw(start);
}
