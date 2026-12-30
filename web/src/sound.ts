import { load, save } from "./store.ts";

const addresses = import.meta.glob<string>("./art/sounds/*.m4a", { eager: true, query: "?url", import: "default" });
export const tunes = ["none", "tavern", "oldTavern", "fjord", "campfire"] as const;
export type Tune = (typeof tunes)[number];
const effects = ["fall", "touch", "stone", "wood"] as const;
export type Effect = (typeof effects)[number];
type Choice = { music: Tune; stones: boolean };

/** Silent until somebody switches it on. The music and the stones don't depend on each other, the device keeps both choices. */
const read = (): Choice => ({
  music: load<Tune>("music", "none", (value): value is Tune => tunes.some((tune) => tune === value)),
  stones: load("stones", false, (value) => typeof value === "boolean"),
});
let { music, stones } = read();
export const chosen = (): Choice => ({ music, stones });
export function choose(next: Partial<Choice>) {
  for (const [key, value] of Object.entries(next)) save(key, value);
  follow();
  wake();
}
/** Another tab may have chosen since. */
export function follow() {
  ({ music, stones } = read());
  if (!stones) hush();
  if (output) hum();
  if (stones) gather();
  rest();
}

/** What this browser can't decode it won't decode later either. A file that did not come is asked for again after the next touch. */
const unreadable = new Set<string>();
async function fetched(name: Effect | Tune, signal: AbortSignal) {
  if (unreadable.has(name)) throw new Error(name);
  const answer = await fetch(addresses[`./art/sounds/${name}.m4a`]!, { signal });
  if (!answer.ok) throw new Error(name);
  const data = await answer.arrayBuffer();
  try {
    // A sound can be decoded before the first touch, but not played.
    return await new OfflineAudioContext(1, 1, 48000).decodeAudioData(data);
  } catch (error) {
    unreadable.add(name);
    throw error;
  }
}
/** In milliseconds. */
const patience = 60_000;
const ready = new Map<Effect, Promise<AudioBuffer>>();
/** All of them every time, so the host learns nothing about the draw. */
function gather() {
  for (const name of effects) {
    if (ready.has(name) || unreadable.has(name)) continue;
    const sound = fetched(name, AbortSignal.timeout(patience));
    ready.set(name, sound);
    sound.catch(() => ready.delete(name));
  }
}
if (stones) gather();

let output: AudioContext | undefined;
/** Of several windows only the one that was touched or shown last is heard. `claim` is the time of the latest one it knows. */
let windows: BroadcastChannel | undefined, elsewhere = false, claim = 0;
const me = Math.random();
const away = () => document.hidden || elsewhere;
/** A browser lets a page sound only after a touch. */
function wake() {
  if (music === "none" && !stones) return;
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
  if (stones) gather();
  hum();
  rest();
}
/** Nothing plays from a page that nobody looks at, and only the chosen tune goes on when they come back. */
function rest() {
  if (away()) {
    hush();
    leaving?.disconnect();
    leaving = undefined;
  }
  const quiet = away() || (music === "none" && !stones && !leaving);
  (quiet ? output?.suspend() : output?.resume())?.catch(() => {});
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

/** All sounds of the stones go through here, so they can be silenced at once. */
let table: GainNode | undefined;
function hush() {
  table?.disconnect();
  table = undefined;
}
/** A sound that is a little late joins in where it should be by now, a very late one is left out. */
export function play(name: Effect) {
  if (!stones || !output || away()) return;
  const mine = (table ??= level(1)), asked = performance.now();
  ready.get(name)?.then((buffer) => {
    const late = (performance.now() - asked) / 1000;
    if (mine === table && late < 0.4) source(buffer, mine).start(0, late);
  }, () => {});
}

/** The music is quiet. When a piece is over, it is silent for a while and then begins again. */
const loudness = 0.55, silence = 8;
type Playing = { tune: Tune; loading: AbortController; level: GainNode; sound?: AudioBufferSourceNode; begins: number };
let current: Playing | undefined;
/** The tune before, while it fades out. */
let leaving: GainNode | undefined;
function hum() {
  if ((current?.tune ?? "none") === music) return;
  leaving?.disconnect();
  leaving = undefined;
  if (current) {
    const now = output!.currentTime, { loading, level: last, sound, begins } = current;
    loading.abort();
    if (sound && begins <= now) {
      leaving = last;
      last.gain.setTargetAtTime(0, now, 0.4);
      sound.stop(now + 2);
    } else {
      last.disconnect();
      sound?.stop();
    }
  }
  current = undefined;
  if (music === "none") return;
  const mine: Playing = { tune: music, loading: new AbortController(), level: level(loudness), begins: 0 };
  current = mine;
  const limit = setTimeout(() => mine.loading.abort(), patience);
  fetched(music, mine.loading.signal).finally(() => clearTimeout(limit)).then((buffer) => {
    const begin = (after: number) => {
      mine.sound = source(buffer, mine.level);
      mine.sound.onended = () => {
        if (current === mine) return begin(silence);
        if (leaving === mine.level) leaving = undefined;
        rest();
      };
      mine.sound.start((mine.begins = output!.currentTime + after));
    };
    if (current === mine) begin(0.5);
  }).catch(() => {
    if (current === mine) current = undefined;
  });
}
