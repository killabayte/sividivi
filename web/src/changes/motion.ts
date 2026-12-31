/** Whoever asks for less movement sees every state at once. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)");

export const delay = (ms: number) => (calm.matches ? Promise.resolve() : new Promise<void>((done) => setTimeout(done, ms)));
export function animate(node: Element, frames: Keyframe[], duration: number, easing = "ease-in-out", more: KeyframeAnimationOptions = {}): Promise<unknown> {
  if (calm.matches) return Promise.resolve();
  return node.animate(frames, { duration, easing, ...more }).finished.catch(() => {});
}
export function fade(node: HTMLElement, from: number, to: number, ms: number) {
  node.style.opacity = String(to);
  return animate(node, [{ opacity: from }, { opacity: to }], ms);
}

export const px = (n: number) => `${n}px`;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const translate = (x: number, y: number) => `translate(${px(x)},${px(y)})`;
export const matrix = (m: number[]) => `matrix3d(${m.join(",")})`;
