import { $ } from "../dom.ts";
import { animate, calm } from "./motion.ts";
import { upright } from "./table.ts";

const files = import.meta.glob<string>("./art/*.webp", { eager: true, query: "?url", import: "default" });
const side = () => (upright.matches ? "tall" : "wide");
const pictures = new Map<string, Promise<HTMLImageElement>>();
function picture(name: string) {
  let coming = pictures.get(name);
  if (!coming) {
    const image = Object.assign(new Image(), { src: files[`./art/${name}.webp`]! });
    pictures.set(name, (coming = image.decode().then(() => image)));
    // One that did not come is asked for again.
    coming.catch(() => pictures.delete(name));
  }
  return coming;
}
/** Every picture of this side of the page is decoded before it is needed. */
function gather() {
  const other = upright.matches ? "wide" : "tall";
  for (const path of Object.keys(files)) if (!path.startsWith(`./art/${other}`)) void picture(path.slice(6, -5)).catch(() => {});
}
gather();

type Pose = "watch" | "lean" | "look";
const host = $(".panda"), lids = $(".panda .blink");
let wanted: Pose = "watch";
export const posed = () => wanted;
/** The head changes in the middle of a blink, so there are never four eyes. */
export async function pose(next: Pose) {
  const last = host.dataset.pose;
  wanted = next;
  if (last === "watch" && next !== last) {
    await animate(lids, [{ opacity: 0 }, { opacity: 1, offset: 0.67 }, { opacity: 1 }], 85);
    if (wanted !== next) return;
  }
  host.dataset.pose = next;
  if (next === "watch" && next !== last) animate(lids, [{ opacity: 1 }, { opacity: 0 }], 104);
}

/**
 * At breakfast one photograph is bent in the graphics card. Every part moves by itself: the jaw, the cheek, the stalk in
 * the paw, the head, the ears and the breath. The places are pixels of the two photographs. Where this can't be done,
 * the photograph stays still.
 */
const places = {
  wide: { size: [784, 496], jaw: [428, 330], reach: [74, 40], lipA: [372, 286], lipB: [478, 322], grip: [566, 366], leaves: [462, 350], spread: [86, 52], head: [438, 205], skull: [212, 190], neck: [420, 360], earA: [402, 60], earB: [588, 162], cheek: [330, 262], eyes: [0.40678, 0.23411, 0.33898, 0.6087] },
  tall: { size: [666, 539], jaw: [358, 336], reach: [68, 40], lipA: [318, 290], lipB: [412, 326], grip: [476, 398], leaves: [400, 362], spread: [76, 54], head: [372, 212], skull: [192, 192], neck: [350, 370], earA: [324, 70], earB: [530, 158], cheek: [272, 268], eyes: [0.389034, 0.224556, 0.417755, 0.588045] },
};
const vertex = "attribute vec2 a; varying vec2 q; void main() { q = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }";
const fragment = `precision highp float;
varying vec2 q;
uniform sampler2D photo, closed;
uniform vec2 size, jaw, reach, lipA, lipB, grip, leaves, spread, head, skull, neck, earA, earB, cheek;
uniform vec4 eyes;
uniform float chew, sway, nod, pull, breath, twitch, lids;
float near(vec2 p, vec2 c, vec2 r, float from, float to) { return 1. - smoothstep(from, to, length((p - c) / r)); }
vec2 turn(vec2 p, vec2 c, float a) { vec2 d = p - c; return c + vec2(d.x * cos(a) + d.y * sin(a), d.y * cos(a) - d.x * sin(a)); }
void main() {
  vec2 p = q * size;
  p.y += breath * 2.6 * (1. - q.y) * (1. - q.y);
  p = mix(p, turn(p, neck, nod), near(p, head, skull, .8, 1.35));
  p -= vec2(.35, -.94) * twitch * 1.5 * (near(p, earA, vec2(60.), .3, 1.2) - near(p, earB, vec2(56.), .3, 1.2));
  p -= (p - cheek) * chew * .034 * near(p, cheek, vec2(78., 90.), .1, 1.);
  p = mix(p, turn(p, grip, pull), near(p, leaves, spread, .45, 1.25));
  vec2 lip = normalize(lipB - lipA), down = vec2(-lip.y, lip.x);
  float low = near(p, jaw, reach, .35, 1.25) * smoothstep(-3., 15., dot(p - lipA, down));
  p += low * (down * chew * 9.5 - lip * sway * 5.);
  vec4 c = texture2D(photo, p / size);
  vec2 e = (p / size - eyes.xy) / eyes.zw;
  if (e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1.) {
    vec4 lid = texture2D(closed, e) * lids;
    c = lid + c * (1. - lid.a);
  }
  gl_FragColor = c;
}`;

const box = $(".breakfast"), canvas = document.createElement("canvas");
let gl: WebGLRenderingContext | null = null, at: (name: string) => WebGLUniformLocation | null = () => null;
function texture(gl: WebGLRenderingContext, unit: number, image: HTMLImageElement) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
}
async function build() {
  // For whoever asks for less movement the photograph is enough.
  if (calm.matches) return;
  const which = side(), { eyes, ...points } = places[which];
  const [photo, closed] = await Promise.all([picture(`${which}-eat`), picture(`${which}-lids`)]);
  if (which !== side() || calm.matches) return;
  gl ??= canvas.getContext("webgl", { antialias: false });
  if (!gl) return;
  const program = gl.createProgram();
  for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "a");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const found = new Map<string, WebGLUniformLocation | null>(), mine = gl;
  at = (name) => found.get(name) ?? found.set(name, mine.getUniformLocation(program, name)).get(name)!;
  for (const [name, [x, y]] of Object.entries(points)) gl.uniform2f(at(name), x!, y!);
  gl.uniform4fv(at("eyes"), eyes);
  gl.uniform1i(at("closed"), 1);
  texture(gl, 0, photo);
  texture(gl, 1, closed);
  const [width, height] = points.size;
  canvas.width = Math.min(width!, Math.round(box.offsetWidth * Math.min(2, devicePixelRatio)));
  canvas.height = Math.round((canvas.width * height!) / width!);
  gl.viewport(0, 0, canvas.width, canvas.height);
  draw({ chew: 0, sway: 0, nod: 0, pull: 0, breath: 0, twitch: 0, lids: 0 });
  box.append(canvas);
  box.classList.add("alive");
  run();
}
function draw(now: Record<"chew" | "sway" | "nod" | "pull" | "breath" | "twitch" | "lids", number>) {
  for (const [name, value] of Object.entries(now)) gl!.uniform1f(at(name), value);
  gl!.clear(gl!.COLOR_BUFFER_BIT);
  gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
}

const between = (a: number, b: number) => a + Math.random() * (b - a);
/** Rises and falls once within `length` seconds. */
const bump = (now: number, start: number, length: number) => (now < start || now > start + length ? 0 : Math.sin(((now - start) / length) * Math.PI) ** 2);
let last = 0, clock = 0, phase = 0, effort = 0, shut = 0, busy = true, until = 5, bite = -9, blink = 2.2, flick = 6;
/** A few unhurried chews, a rest with the mouth closed, then the next bite. Nothing here repeats exactly. */
function live(now: number) {
  const step = Math.min(0.05, (now - last) / 1000);
  last = now;
  clock += step;
  if (clock > until) {
    busy = !busy;
    until = clock + (busy ? between(4.5, 8) : between(1.3, 2.8));
    if (busy) bite = clock;
  }
  if (clock > blink + 0.24) blink = clock + between(2.4, 6.4);
  if (clock > flick + 0.34) flick = clock + between(5, 12);
  effort += (Number(busy) - effort) * (1 - Math.exp(-step * 4.2));
  shut += (1 - shut) * (1 - Math.exp(-step * 3.4));
  phase += step * (1.22 + 0.16 * Math.sin(clock * 0.71)) * 2 * Math.PI * (0.25 + 0.75 * effort);
  const wave = 0.5 - 0.5 * Math.cos(phase), taking = bump(clock, bite, 1.15);
  draw({
    chew: shut * (1 - effort * wave * 0.86) * (1 - taking * 0.9),
    sway: effort * Math.sin(phase + 0.6),
    nod: -0.011 * Math.sin(clock * 0.52) - 0.007 * effort * Math.sin(phase - 0.5) + 0.032 * taking,
    pull: 0.042 * effort * Math.sin(phase - 0.9) - 0.075 * taking + 0.012 * Math.sin(clock * 0.9),
    breath: 0.5 - 0.5 * Math.cos((clock * 2 * Math.PI) / 4.6),
    twitch: 0.5 * effort * wave + 1.6 * bump(clock, flick, 0.34),
    lids: Math.min(1, bump(clock, blink, 0.24) * 1.5),
  });
}
let running = 0, eating = false, seen = false;
/** It moves while somebody can see it. */
function run() {
  cancelAnimationFrame(running);
  if (!eating || !seen || calm.matches || !box.classList.contains("alive")) return;
  last = performance.now();
  running = requestAnimationFrame(function next(now) {
    live(Math.max(now, last));
    running = requestAnimationFrame(next);
  });
}
new IntersectionObserver((entries) => {
  seen = entries.at(-1)!.isIntersecting;
  run();
}).observe(box);
/** Back to the photograph. */
function rest() {
  box.classList.remove("alive");
  canvas.remove();
  run();
}
calm.addEventListener("change", () => (calm.matches ? rest() : set()));
// The graphics card can be taken away at any time, for example after a sleep, and come back later.
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  rest();
});
canvas.addEventListener("webglcontextrestored", () => set());
export function eat() {
  eating = true;
  run();
}
function set() {
  build().catch(() => {});
}
upright.addEventListener("change", () => {
  gather();
  set();
});
set();
