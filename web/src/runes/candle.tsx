import { isEve } from "./eve.ts";

/** What lies on the cloth on New Year's Eve and the days after it. */
export function Candle({ day }: { day: string }) {
  return isEve(day) ? <div class="eve" aria-hidden="true"><i class="candle" /><i class="spruce" /><i class="mandarin" /></div> : null;
}
