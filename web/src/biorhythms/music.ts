import { away, output, playFor, wake } from "../output.ts";
import { load, save } from "../store.ts";

/** Four pieces that grow livelier with the overall rhythm: under 40, from 40, from 60 and from 82. */
const steps = ["slow", "sunny", "dancing", "full"] as const;
/** A piece begins once and then goes round between these two seconds of its file. The seconds around both places sound alike, so no seam is heard. */
const rounds: Record<Step, [number, number]> = { slow: [1, 49], sunny: [39.26, 74.16942], dancing: [10.574, 57.78773], full: [1, 60.07775] };
type Step = (typeof steps)[number];
export const stepOf = (percent: number): Step => steps[[40, 60, 82].filter((edge) => percent >= edge).length]!;
const addresses = import.meta.glob<string>("./music/*.m4a", { eager: true, query: "?url", import: "default" });

/** Without popovers there is no panel to switch the music off in. */
const hasPanel = CSS.supports("selector(:popover-open)");
/** Whoever has silenced the runes finds silence here too, until they choose otherwise. */
const read = () => hasPanel && load("rhythm", load<unknown>("music", "road", (kept): kept is unknown => kept !== undefined) !== "none", (kept) => typeof kept === "boolean");
let on = read(), wanted: Step = "sunny";
export const isOn = () => on;
export function choose(yes: boolean) {
  if (!hasPanel) return;
  save("rhythm", yes);
  on = yes;
  wake();
}
/** Another tab may have chosen since. */
export function recall() {
  on = read();
  if (output) hum();
}
export function follow(percent: number) {
  wanted = stepOf(percent);
  if (output) hum();
}

/** All four are asked for at once, so the host can't tell from the requests how somebody feels. */
let files: Record<Step, Promise<ArrayBuffer>> | undefined;
const fetchAll = () => Object.fromEntries(steps.map((step) => {
  const file = fetch(addresses[`./music/${step}.m4a`]!, { signal: AbortSignal.timeout(60_000) }).then((answer) => {
    if (!answer.ok) throw new Error(step);
    return answer.arrayBuffer();
  });
  // A file that did not come is asked for again after the next touch, with the others.
  file.catch(() => (files = undefined));
  return [step, file];
})) as Record<Step, Promise<ArrayBuffer>>;

/** In memory a piece is large, so only the last two are kept. One that is on its way is not asked for again. */
const decoded = new Map<Step, AudioBuffer>(), coming = new Map<Step, Promise<AudioBuffer | undefined>>();
async function decode(step: Step) {
  try {
    const file = await (files ??= fetchAll())[step];
    // The paper may have moved on meanwhile.
    return current?.step === step ? await output!.decodeAudioData(file.slice(0)) : undefined;
  } finally {
    coming.delete(step);
  }
}
async function piece(step: Step) {
  let buffer = decoded.get(step);
  if (!buffer) {
    if (!coming.has(step)) coming.set(step, decode(step));
    buffer = await coming.get(step);
  }
  if (!buffer) return;
  decoded.delete(step);
  decoded.set(step, buffer);
  for (const old of [...decoded.keys()].slice(0, -2)) decoded.delete(old);
  return buffer;
}

type Playing = { step: Step; level?: GainNode; sound?: AudioBufferSourceNode };
let current: Playing | undefined;
/** Pieces that are fading out. */
const leaving = new Set<Playing>();
function drop(last: Playing) {
  last.sound?.stop();
  last.level?.disconnect();
  leaving.delete(last);
}

function hum() {
  const step = on ? wanted : undefined;
  if (current?.step === step) return;
  if (current?.level) {
    const now = output!.currentTime;
    leaving.add(current);
    current.level.gain.cancelScheduledValues(now).setTargetAtTime(0, now, 0.5);
    setTimeout(drop, 3000, current);
    // Whoever is away would hear the end of it when they come back.
    if (away()) drop(current);
  }
  current = undefined;
  if (!step) return;
  const mine: Playing = { step };
  current = mine;
  piece(step).then((buffer) => {
    if (current !== mine || !buffer) return;
    const level = (mine.level = output!.createGain()), sound = (mine.sound = output!.createBufferSource()), [loopStart, loopEnd] = rounds[step];
    level.gain.value = 0;
    level.gain.setTargetAtTime(0.5, output!.currentTime, 0.7);
    level.connect(output!.destination);
    Object.assign(sound, { buffer, loop: true, loopStart, loopEnd });
    sound.connect(level);
    sound.start();
  }).catch(() => {
    if (current === mine) current = undefined;
  });
}
playFor({ wake: hum, leave: () => leaving.forEach((last) => drop(last)) });
