/** What a page plays: it starts or goes on after a touch, and drops what must not be heard later when nobody listens. */
type Player = { wake(): void; leave(): void };
let player: Player;

export let output: AudioContext | undefined;
/** To make one holds the page up for a sixth of a second, so that is done before the first touch, while nothing moves. */
let spare: AudioContext | undefined;
function make() {
  try {
    return new AudioContext();
  } catch {
    // No sound here, or too many pages have it already.
    return undefined;
  }
}
/** Of several windows only the one that was touched or shown last is heard. `claim` is the time of the latest one it knows. */
let windows: BroadcastChannel | undefined, elsewhere = false, claim = 0, over = false;
const me = Math.random();
export const away = () => document.hidden || elsewhere;

/** A browser lets a page sound only after a touch. */
export function wake() {
  if (over) return;
  output ??= spare ?? make();
  if (!output) return;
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
  player.wake();
  rest();
}

/** Ends all sound of this page for good. */
export function silence() {
  over = true;
  (output ?? spare)?.close().catch(() => {});
}

/** Nothing plays from a page that nobody looks at. */
export function rest() {
  if (away()) player.leave();
  (away() ? output?.suspend() : output?.resume())?.catch(() => {});
}

export function playFor(page: Player) {
  player = page;
  document.addEventListener("click", wake, true);
  setTimeout(() => {
    if (!output && !over) spare = make();
  }, 1000);
  document.addEventListener("visibilitychange", () => (document.hidden || !output ? rest() : wake()));
}
