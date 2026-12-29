import { useEffect, useState } from "preact/hooks";
import { today } from "./draw.ts";

/** Today by the clock of the device, and a way to look at the clock again. */
export function useToday(): [string, () => void] {
  const [day, setDay] = useState(today);
  const look = () => setDay(today());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      look();
      clearTimeout(timer);
      const now = new Date();
      timer = setTimeout(wait, +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - +now);
    };
    wait();
    // A sleeping device is late with its timers.
    document.addEventListener("visibilitychange", wait);
    addEventListener("pageshow", wait);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wait);
      removeEventListener("pageshow", wait);
    };
  }, []);
  return [day, look];
}
