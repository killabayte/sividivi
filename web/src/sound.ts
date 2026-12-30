import { load, save } from "./store.ts";

const addresses = import.meta.glob<string>("./art/sounds/*.m4a", { eager: true, query: "?url", import: "default" });
export const tunes = ["none", "company", "road", "hearth"] as const;
export type Tune = (typeof tunes)[number];
const effects = ["fall", "touch", "stone", "wood"] as const;
export type Effect = (typeof effects)[number];

/** Without popovers there is no panel to switch the music off in, see style.css. */
const hasPanel = CSS.supports("selector(:popover-open)");
/** A new visitor hears the road from the first touch. The stones are always heard. */
const read = () => hasPanel ? load<Tune>("music", "road", (value): value is Tune => tunes.some((tune) => tune === value)) : "none";
let music = read();
export const chosen = () => music;
export function choose(tune: Tune) {
  save("music", tune);
  follow();
  wake();
}
/** Another tab may have chosen since. */
export function follow() {
  music = read();
  if (output) hum();
  rest();
}

/** In milliseconds. */
const patience = 60_000;
/** What this browser can't decode it won't decode later either. A file that did not come is asked for again after the next touch. */
const unreadable = new Set<string>();
async function fetched(name: Effect | Tune | "fire", loading: AbortController) {
  if (unreadable.has(name)) throw new Error(name);
  const limit = setTimeout(() => loading.abort(), patience);
  const data = await fetch(addresses[`./art/sounds/${name}.m4a`]!, { signal: loading.signal }).then((answer) => {
    if (!answer.ok) throw new Error(name);
    return answer.arrayBuffer();
  }).finally(() => clearTimeout(limit));
  try {
    // A sound can be decoded before the first touch, but not played.
    return await new OfflineAudioContext(1, 1, 48000).decodeAudioData(data);
  } catch (error) {
    unreadable.add(name);
    throw error;
  }
}
const ready = new Map<Effect, Promise<AudioBuffer>>();
/** All of them every time, so the host learns nothing about the draw. */
function gather() {
  for (const name of effects) {
    if (ready.has(name) || unreadable.has(name)) continue;
    const sound = fetched(name, new AbortController());
    ready.set(name, sound);
    sound.catch(() => ready.delete(name));
  }
}
gather();

let output: AudioContext | undefined;
/** Of several windows only the one that was touched or shown last is heard. `claim` is the time of the latest one it knows. */
let windows: BroadcastChannel | undefined, elsewhere = false, claim = 0;
const me = Math.random();
const away = () => document.hidden || elsewhere;
/** A browser lets a page sound only after a touch. */
function wake() {
  try {
    output ??= new AudioContext();
  } catch {
    return;
  }
  windows ??= Object.assign(new BroadcastChannel("sividivi:sound"), {
    onmessage: ({ data: [time, other] }: MessageEvent<[number, number]>) => {
      // Two windows shown together hear each other late, so the earlier claim gives way.
      if (time < claim || (time === claim && other < me)) return;
      claim = time;
      elsewhere = true;
      rest();
    },
  });
  windows.postMessage([(claim = Math.max(Date.now(), claim + 1)), me]);
  elsewhere = false;
  gather();
  hum();
  rest();
}
/** Nothing plays from a page that nobody looks at, and only the chosen tune goes on when they come back. */
function rest() {
  if (away()) {
    table?.disconnect();
    table = undefined;
    for (const last of leaving) last.disconnect();
    leaving.clear();
  }
  (away() ? output?.suspend() : output?.resume())?.catch(() => {});
}
document.addEventListener("click", wake, true);
document.addEventListener("visibilitychange", () => (document.hidden || !output ? rest() : wake()));

const level = (gain: number) => {
  const node = output!.createGain();
  node.gain.value = gain;
  node.connect(output!.destination);
  return node;
};
const source = (buffer: AudioBuffer, to: AudioNode) => {
  const sound = output!.createBufferSource();
  sound.buffer = buffer;
  sound.connect(to);
  return sound;
};

/** All sounds of the stones go through here. A page that nobody looks at drops them at once. */
let table: GainNode | undefined;
/** A sound that is a little late joins in where it should be by now, a very late one is left out. What comes back ends it early. */
export function play(name: Effect) {
  if (!output || away()) return;
  const mine = (table ??= level(1)), asked = performance.now();
  let sound: AudioBufferSourceNode | undefined, over = false;
  ready.get(name)?.then((buffer) => {
    const late = (performance.now() - asked) / 1000;
    if (over || mine !== table || late >= 0.4) return;
    sound = source(buffer, mine);
    sound.start(0, late);
  }, () => {});
  return () => {
    over = true;
    sound?.stop();
  };
}

/** The music is quiet, and a fire burns beside the players. */
const loudness = 0.55;
/**
 * The fire and every piece go round between the first second of their file and this one. What lies outside is the same
 * sound, so no seam is heard. A piece grows softer at the end of its round and comes back slowly.
 */
const rounds = { fire: 39.4, company: 105, road: 78, hearth: 119 };
type Playing = { tune: Tune; loading: AbortController; level: GainNode; sounds: AudioBufferSourceNode[] };
let current: Playing | undefined;
/** The tunes before, while they fade out. */
const leaving = new Set<GainNode>();
function hum() {
  if ((current?.tune ?? "none") === music) return;
  if (current) {
    const now = output!.currentTime, { loading, level: last, sounds } = current;
    loading.abort();
    if (sounds.length) {
      leaving.add(last);
      sounds[0]!.onended = () => {
        last.disconnect();
        leaving.delete(last);
      };
      last.gain.setTargetAtTime(0, now, 0.4);
      for (const sound of sounds) sound.stop(now + 2);
    } else last.disconnect();
  }
  current = undefined;
  // `wake` comes here again when somebody returns to this window.
  if (music === "none" || away() || unreadable.has(music) || unreadable.has("fire")) return;
  const mine: Playing = { tune: music, loading: new AbortController(), level: level(loudness), sounds: [] };
  current = mine;
  const names = ["fire", music] as const;
  Promise.all(names.map((name) => fetched(name, mine.loading))).then((buffers) => {
    if (current !== mine) return;
    mine.sounds = buffers.map((buffer, i) => Object.assign(source(buffer, mine.level), { loop: true, loopStart: 1, loopEnd: rounds[names[i]!] }));
    const [fire, piece] = mine.sounds;
    fire!.start();
    piece!.start(output!.currentTime + 1.5);
  }).catch(() => {
    // One of the two did not come, so the other isn't needed.
    mine.loading.abort();
    if (current !== mine) return;
    mine.level.disconnect();
    current = undefined;
    rest();
  });
}
