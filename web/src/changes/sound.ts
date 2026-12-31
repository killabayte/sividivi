import { away, output, playFor, wake } from "../output.ts";
import { load, save } from "../store.ts";

const files = import.meta.glob<string>(["./sounds/*.m4a", "./music/*.m4a"], { eager: true, query: "?url", import: "default" });
async function fetched(path: string): Promise<ArrayBuffer> {
  const answer = await fetch(files[path]!, { signal: AbortSignal.timeout(60_000) });
  if (!answer.ok) throw new Error(path);
  return answer.arrayBuffer();
}

const loudness = { rattle: 0.36, land: 0.5, brush: 0.45, paper: 0.43, drop: 0.32 };
type Effect = keyof typeof loudness;
const ready = new Map<Effect, Promise<AudioBuffer>>();
/** What this browser can't read is not asked for again. */
const unreadable = new Set<Effect>();
/** A sound can be decoded before the first touch, but not played. One that did not come is asked for again after the next touch. */
function gather() {
  for (const name of Object.keys(loudness) as Effect[]) {
    if (ready.has(name) || unreadable.has(name)) continue;
    const sound = fetched(`./sounds/${name}.m4a`).then((file) => new OfflineAudioContext(1, 1, 48000).decodeAudioData(file).catch((error) => {
      unreadable.add(name);
      throw error;
    }));
    ready.set(name, sound);
    sound.catch(() => ready.delete(name));
  }
}
gather();

type Playing = { sound: AudioBufferSourceNode; level: GainNode };
/** What a page that nobody looks at drops at once. */
const heard = new Set<Playing>();
function start(buffer: AudioBuffer, gain: number): Playing {
  const level = output!.createGain(), sound = output!.createBufferSource(), mine = { sound, level };
  level.gain.value = gain;
  level.connect(output!.destination);
  sound.buffer = buffer;
  sound.connect(level);
  heard.add(mine);
  sound.addEventListener("ended", () => {
    level.disconnect();
    heard.delete(mine);
  });
  return mine;
}
/** A sound that is a little late joins in where it should be by now, a very late one is left out. */
export async function play(name: Effect, rate = 1): Promise<Playing | undefined> {
  if (!output || away()) return;
  const asked = performance.now(), buffer = await ready.get(name)?.catch(() => undefined), late = (performance.now() - asked) / 1000;
  if (!buffer || away() || late >= 0.4) return;
  const mine = start(buffer, loudness[name]);
  mine.sound.playbackRate.value = rate;
  mine.sound.start(0, late);
  return mine;
}

/** The coins in the hand: one take after another while the hand moves, and silence soon after it lets go. */
let shaking: Promise<Playing | undefined> | undefined, moved = 0;
export function rattle() {
  moved = performance.now();
  if (shaking) return;
  const mine = (shaking = play("rattle", 0.94 + Math.random() * 0.12));
  mine.then((take) => {
    if (!take) return shaking === mine && (shaking = undefined);
    take.sound.addEventListener("ended", () => {
      if (shaking !== mine) return;
      shaking = undefined;
      if (performance.now() - moved < 180) rattle();
    });
  });
}
export function release() {
  shaking?.then((take) => {
    if (!take) return;
    take.level.gain.setTargetAtTime(0, output!.currentTime, 0.035);
    take.sound.stop(output!.currentTime + 0.2);
  });
  shaking = undefined;
}

/** Five calm pieces in turn, a different one first each time. Between two of them only the water is heard. */
const tunes = 5, pause = 1.8;
/** The water goes round between these seconds of its file. What lies outside is the same sound, so no seam is heard. */
const round = { loop: true, loopStart: 0.5, loopEnd: 38.5 };
/** Without popovers there is no panel to switch the music off in. */
const hasPanel = CSS.supports("selector(:popover-open)");
/** Whoever has silenced the runes finds silence here too, until they choose otherwise. */
const read = () => hasPanel && load("water", load<unknown>("music", "road", (kept): kept is unknown => kept !== undefined) !== "none", (kept) => typeof kept === "boolean");
type Music = { level: GainNode; sounds: Set<AudioBufferSourceNode> };
let on = read(), current: Music | undefined, failed = 0;
function end({ level, sounds }: Music) {
  for (const sound of sounds) sound.stop();
  level.disconnect();
}
export const isOn = () => on;
export function choose(yes: boolean) {
  save("water", yes);
  on = yes;
  wake();
}
/** Another tab may have chosen since. */
export function recall() {
  on = read();
  if (output) hum();
}
const buffer = async (name: string | number) => output!.decodeAudioData(await fetched(`./music/${name}.m4a`));
function hum() {
  if (on === !!current) return;
  if (!on) {
    current!.level.gain.setTargetAtTime(0, output!.currentTime, 0.4);
    setTimeout(end, 2500, current);
    current = undefined;
    return;
  }
  // After three failures there is silence until the next visit.
  if (failed > 2) return;
  const level = output!.createGain(), mine: Music = (current = { level, sounds: new Set() });
  level.gain.value = 0;
  level.gain.setTargetAtTime(0.5, output!.currentTime, 0.5);
  level.connect(output!.destination);
  const add = (file: AudioBuffer, more: object = {}) => {
    const sound = Object.assign(output!.createBufferSource(), { buffer: file, ...more });
    sound.connect(level);
    mine.sounds.add(sound);
    return sound;
  };
  const next = async (tune: number, after: number) => {
    const file = await buffer(tune + 1);
    if (current !== mine) return;
    const sound = add(file);
    sound.onended = () => {
      mine.sounds.delete(sound);
      if (current === mine) next((tune + 1) % tunes, pause).catch(give);
    };
    sound.start(output!.currentTime + after);
  };
  const give = () => {
    if (current !== mine) return;
    failed++;
    end(mine);
    current = undefined;
  };
  buffer("water").then((file) => current === mine && add(file, round).start()).catch(give);
  next(Math.floor(Math.random() * tunes), 0).catch(give);
}

playFor({
  wake() {
    gather();
    hum();
  },
  leave() {
    for (const { level } of heard) level.disconnect();
    heard.clear();
    shaking = undefined;
  },
});
