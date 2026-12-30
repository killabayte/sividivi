import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const box = (page: Page) => page.getByRole("checkbox", { name: "Sound of the stones" });
const tune = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
/** The names of the sounds the site has asked for. */
const asked = (page: Page) => {
  const names: string[] = [];
  page.on("request", (request) => /\.m4a$/.test(request.url()) && names.push(request.url().match(/(\w+)-[^/]+$/)![1]!));
  return names;
};
/** Every sound that was started: when on the clock of the page, and from when to when on the clock of the sound. */
type Heard = { at: number; from: number; to: number };
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: Heard[] }).heard);

test.beforeEach(({ context }) => context.addInitScript(() => {
  const heard: Heard[] = [], mine = new Map<AudioBufferSourceNode, Heard>();
  Object.assign(window, { heard, awake: () => [...mine.keys()].some(({ context }) => context.state === "running") });
  const { start, stop } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
    const from = Math.max(when, this.context.currentTime);
    mine.set(this, { at: performance.now(), from, to: from + this.buffer!.duration });
    heard.push(mine.get(this)!);
    start.call(this, when, offset);
  };
  AudioScheduledSourceNode.prototype.stop = function (when = 0) {
    mine.get(this as AudioBufferSourceNode)!.to = Math.max(when, this.context.currentTime);
    stop.call(this, when);
  };
}));

test("nothing is asked for or heard until it is switched on", async ({ page }) => {
  const names = asked(page);
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await button(page, "Sound").click();
  await expect(tune(page, "No music")).toBeChecked();
  await expect(box(page)).not.toBeChecked();
  expect(names).toEqual([]);
  expect(await heard(page)).toEqual([]);
});

test("the music stays after a reload, and no tune begins after it was switched off", async ({ page, context }) => {
  const names = asked(page);
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Old tavern").check();
  // Another tab changes the stones only.
  const other = await context.newPage();
  await other.goto("./");
  await button(other, "Sound").click();
  await box(other).check();
  await other.close();
  await expect(box(page)).toBeChecked();
  await box(page).uncheck();
  await page.reload();
  await button(page, "Sound").click();
  await expect(tune(page, "Old tavern")).toBeChecked();
  await expect(box(page)).not.toBeChecked();
  expect(new Set(names.splice(0))).toEqual(new Set(["oldTavern", "fall", "touch", "stone", "wood"]));

  // It is switched off in the moment between the start and the first note.
  await page.reload();
  await page.evaluate(() => {
    const { heard } = window as unknown as { heard: Heard[] };
    const off = () => (heard.length ? document.querySelector<HTMLInputElement>(".sounds input")!.click() : setTimeout(off, 10));
    off();
  });
  await button(page, "Sound").click();
  await expect(tune(page, "No music")).toBeChecked();
  const [only, ...more] = await heard(page);
  expect(only!.to).toBeLessThanOrEqual(only!.from);
  expect(more).toEqual([]);
});

test("of two windows only the one touched last is heard", async ({ page, context }) => {
  const awake = (window: Page) => window.evaluate(() => (globalThis as unknown as { awake: () => boolean }).awake());
  const other = await context.newPage();
  for (const window of [page, other]) await window.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Fjord").check();
  await expect.poll(() => awake(page)).toBe(true);
  await button(other, "Sound").click();
  await expect.poll(() => awake(other)).toBe(true);
  await expect.poll(() => awake(page)).toBe(false);
  await tune(page, "Tavern").check();
  await expect.poll(() => awake(other)).toBe(false);
  await expect.poll(() => awake(page)).toBe(true);
});

test("the stones are heard when they fall and when one lies in its place", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const names = asked(page);
  await page.goto("./");
  await button(page, "Sound").click();
  await box(page).check();
  await page.reload();
  await page.waitForLoadState("networkidle");
  expect(new Set(names.splice(0))).toEqual(new Set(["fall", "touch", "stone", "wood"]));

  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect.poll(async () => (await heard(page)).length).toBe(3);
  const [, touch, laid] = await heard(page);
  expect(laid!.at - touch!.at).toBeGreaterThan(1300);
  // The host learns nothing about the draw: both the stone and the wood were there before it.
  expect(names).toEqual([]);
});

test("a stone that is switched off while it turns lies down in silence", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("./");
  await button(page, "Sound").click();
  await box(page).check();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Escape");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await page.locator(".sounds input").last().evaluate((input: HTMLInputElement) => input.click());
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(page.locator(".fresh")).toHaveCount(0);
  expect(await heard(page)).toHaveLength(2);
});

test("a sound that can't be loaded stops nothing", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  await page.route("**/*.m4a", (route) => route.abort());
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Fjord").check();
  await box(page).check();
  await page.keyboard.press("Escape");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  expect(await heard(page)).toEqual([]);
  expect(problems).toEqual([]);
});
