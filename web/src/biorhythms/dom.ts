export const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
export const all = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
export const clamp = (x: number, min: number, max: number) => Math.min(max, Math.max(min, x));
/** Writes only what has changed: the page is read again with every day the paper moves. */
export function put(place: Element, text: string) {
  if (place.textContent !== text) place.textContent = text;
}
export const path = (line: Element, d: string) => line.setAttribute("d", d);
export const move = (line: Element, x: number, y = 0) => line.setAttribute("transform", `translate(${x} ${y})`);
