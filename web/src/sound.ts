import type { Piece } from "./runes/stones.ts";
import { load, save } from "./store.ts";

const addresses = import.meta.glob<string>("./art/sounds/*.m4a", { eager: true, query: "?url", import: "default" });
export const tunes = ["none", "tavern", "oldTavern", "fjord", "campfire"] as const;
export type Tune = (typeof tunes)[number];
const effects = ["fall", "touch", "stone", "wood"] as const;
type Effect = (typeof effects)[number];

/** Silent until somebody switches it on. The music and the stones don't depend on each other, the device keeps both choices. */
let music = load<Tune>("music", "none", (value): value is Tune => tunes.some((tune) => tune === value));
let stones = load("stones", false, (value) => typeof value === "boolean");
export const chosen = () => ({ music, stones });
export function choose(next: Partial<ReturnType<typeof chosen>>) {
  ({ music, stones } = { music, stones, ...next });
  save("music", music);
  save("stones", stones);
  wake();
}

// A sound can be decoded before the first touch, but not played.
const fetched = (name: Effect | Tune) =>
  fetch(addresses[`./art/sounds/${name}.m4a`]!)
    .then((answer) => answer.arrayBuffer())
    .then((data) => new OfflineAudioContext(1, 1, 48000).decodeAudioData(data));
const ready = new Map<Effect, Promise<AudioBuffer>>();
/** All of them every time, so the host learns nothing about the draw. What failed is asked for again after the next touch. */
const gather = () => effects.forEach((name) => {
  if (ready.has(name)) return;
  const sound = fetched(name);
  ready.set(name, sound);
  sound.catch(() => ready.delete(name));
});
if (stones) gather();

let output: AudioContext | undefined;
/** A browser lets a page sound only after a touch. */
function wake() {
  const silent = music === "none" && !stones;
  if (silent && !output) return;
  output ??= new AudioContext();
  if (stones) gather();
  hum();
  if (silent) setTimeout(rest, 2500);
  else rest();
}
/** Nothing plays from a page that nobody looks at. */
function rest() {
  const quiet = document.hidden || (music === "none" && !stones);
  (quiet ? output?.suspend() : output?.resume())?.catch(() => {});
}
document.addEventListener("click", wake, true);
document.addEventListener("visibilitychange", rest);

const source = (buffer: AudioBuffer, to: AudioNode) => {
  const sound = output!.createBufferSource();
  sound.buffer = buffer;
  sound.connect(to);
  return sound;
};

/** `after` is in milliseconds. A sound that is a little late joins in where it should be by now, a very late one is left out. */
export function play(name: Effect, after = 0) {
  if (!stones) return;
  const due = performance.now() + after;
  ready.get(name)?.then((buffer) => {
    const wait = (due - performance.now()) / 1000;
    if (stones && output && wait > -0.4) source(buffer, output.destination).start(output.currentTime + Math.max(0, wait), Math.max(0, -wait));
  }, () => {});
}
const wooden: Piece[] = ["oak", "yew", "ash", "driftwood", "birch"];
export const lay = (piece: Piece, after: number) => play(wooden.includes(piece) ? "wood" : "stone", after);

/** The music is quiet. When a piece is over, it is silent for a while and then begins again. */
const loudness = 0.55, silence = 8;
type Playing = { tune: Tune; level: GainNode; sound?: AudioBufferSourceNode };
let current: Playing | undefined;
function hum() {
  if ((current?.tune ?? "none") === music) return;
  const now = output!.currentTime;
  current?.level.gain.setTargetAtTime(0, now, 0.4);
  current?.sound?.stop(now + 2);
  current = undefined;
  if (music === "none") return;
  const mine: Playing = { tune: music, level: output!.createGain() };
  current = mine;
  mine.level.gain.value = loudness;
  mine.level.connect(output!.destination);
  fetched(music).then((buffer) => {
    const begin = (after: number) => {
      if (current !== mine) return;
      mine.sound = source(buffer, mine.level);
      mine.sound.onended = () => begin(silence);
      mine.sound.start(output!.currentTime + after);
    };
    begin(0.5);
  }).catch(() => {
    if (current === mine) current = undefined;
  });
}
