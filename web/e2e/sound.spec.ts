import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const tune = (page: Page, name: string) => page.getByRole("radio", { name, exact: true });
/** What the site asks for every time, so that the host learns nothing about the draw. */
const stones = ["fall", "touch", "stone", "wood"];
/** The names of the sounds the site has asked for. */
const asked = (page: Page) => {
  const names: string[] = [];
  page.on("request", (request) => /\.m4a$/.test(request.url()) && names.push(request.url().match(/(\w+)-[^/]+$/)![1]!));
  return names;
};
/** Every sound that was started: when on the clock of the page, from when to when on the clock of the sound, and between which seconds it goes round. */
type Heard = { at: number; from: number; to: number; round?: [number, number] };
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: Heard[] }).heard);
const awake = (page: Page) => page.evaluate(() => (window as unknown as { awake: () => boolean }).awake());

test.beforeEach(({ context }) => context.addInitScript(() => {
  const heard: Heard[] = [], mine = new Map<AudioBufferSourceNode, Heard>(), outputs: AudioContext[] = [];
  window.AudioContext = class extends AudioContext {
    constructor() {
      super();
      outputs.push(this);
    }
  };
  Object.assign(window, { heard, awake: () => outputs.some(({ state }) => state === "running") });
  const { start, stop } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
    const from = Math.max(when, this.context.currentTime);
    mine.set(this, this.loop ? { at: performance.now(), from, to: Infinity, round: [this.loopStart, this.loopEnd] } : { at: performance.now(), from, to: from + this.buffer!.duration });
    heard.push(mine.get(this)!);
    start.call(this, when, offset);
  };
  AudioScheduledSourceNode.prototype.stop = function (when = 0) {
    mine.get(this as AudioBufferSourceNode)!.to = Math.max(when, this.context.currentTime);
    stop.call(this, when);
  };
}));

/** Somebody who has chosen "No music" before. */
const withoutMusic = (page: Page) => page.addInitScript(() => localStorage.setItem("sividivi:1:music", '"none"'));

test("the road to the inn begins with the first touch, and no music comes when none is chosen", async ({ page }) => {
  const names = asked(page);
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(new Set(names.splice(0))).toEqual(new Set(stones));
  expect(await heard(page)).toEqual([]);
  await page.getByRole("heading", { level: 1 }).click();
  await expect.poll(async () => (await heard(page)).length).toBe(2);
  expect(new Set(names)).toEqual(new Set(["road", "fire"]));
  await button(page, "Sound").click();
  await expect(tune(page, "Road to the inn")).toBeChecked();
  await tune(page, "No music").check();
  for (const { from, to } of await heard(page)) expect(to - from).toBeLessThan(10);

  await page.reload();
  await page.waitForLoadState("networkidle");
  names.length = 0;
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  expect(names).toEqual([]);
  expect((await heard(page)).every(({ round }) => !round)).toBe(true);
});

test("a browser that can't show the panel plays no music", async ({ page }) => {
  await page.addInitScript(() => {
    const { supports } = CSS;
    CSS.supports = (...what: [string]) => !what[0].includes(":popover-open") && supports.apply(CSS, what);
  });
  const names = asked(page);
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  expect(new Set(names)).toEqual(new Set(stones));
});

test("the music stays after a reload, and it ends soon after it was switched off", async ({ page }) => {
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "By the hearth").check();
  await page.reload();
  await button(page, "Sound").click();
  await expect(tune(page, "By the hearth")).toBeChecked();
  await expect.poll(async () => (await heard(page)).length).toBe(2);
  expect((await heard(page)).map(({ to }) => to)).toEqual([Infinity, Infinity]);
  await tune(page, "No music").check();
  const [fire, piece, ...more] = await heard(page);
  expect(piece!.to).toBe(fire!.to);
  expect(fire!.to - fire!.from).toBeLessThan(10);
  expect(more).toEqual([]);
});

test("of two windows only the one touched last is heard", async ({ page, context }) => {
  const other = await context.newPage();
  const names = asked(page), others = asked(other);
  for (const window of [page, other]) await window.goto("./");
  await button(page, "Sound").click();
  await tune(page, "By the hearth").check();
  await expect.poll(() => awake(page)).toBe(true);
  await button(other, "Sound").click();
  await expect.poll(() => awake(other)).toBe(true);
  await expect.poll(() => awake(page)).toBe(false);
  // The silent window asks for nothing when the other one chooses.
  names.length = 0;
  await tune(other, "Road to the inn").check();
  await expect(tune(page, "Road to the inn")).toBeChecked();
  await expect.poll(() => others).toContain("road");
  expect(names).toEqual([]);
  await tune(page, "Good company").check();
  await expect.poll(() => awake(other)).toBe(false);
  await expect.poll(() => awake(page)).toBe(true);
});

test("the stones are always heard, and they fall as long as their sound lasts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await withoutMusic(page);
  // What a device remembers from the time of the switch changes nothing.
  await page.addInitScript(() => localStorage.setItem("sividivi:1:stones", "false"));
  const names = asked(page);
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  expect(new Set(names.splice(0))).toEqual(new Set(stones));

  await button(page, "Cast the runes").click();
  const falling = page.locator(".falling");
  await expect(falling).toBeVisible();
  const seconds = await falling.evaluate((cloth) => Math.max(...cloth.getAnimations({ subtree: true }).map((motion) => Number(motion.effect!.getComputedTiming().endTime)))) / 1000;
  await button(page, "Rune 8").click();
  await expect.poll(async () => (await heard(page)).length).toBe(3);
  const [fall, touch, laid] = await heard(page);
  expect(Math.abs(seconds - (fall!.to - fall!.from))).toBeLessThan(0.15);
  expect(laid!.at - touch!.at).toBeGreaterThan(1300);
  // The host learns nothing about the draw: both the stone and the wood were there before it.
  expect(names).toEqual([]);
});

test("a sound that can't be loaded stops nothing", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  await page.route("**/*.m4a", (route) => route.abort());
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Good company").check();
  await page.keyboard.press("Escape");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  expect(await heard(page)).toEqual([]);
  expect(problems).toEqual([]);
});

test("a device that remembers a piece from before gets the road, which goes round without an end", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("sividivi:1:music", '"fiddler"'));
  await page.goto("./");
  await button(page, "Sound").click();
  await expect(tune(page, "Road to the inn")).toBeChecked();
  await expect.poll(async () => (await heard(page)).length).toBe(2);
  const [fire, piece] = await heard(page);
  expect(piece!.from).toBeGreaterThan(fire!.from + 1);
  expect(fire).toMatchObject({ to: Infinity, round: [1, 39.4] });
  expect(piece).toMatchObject({ to: Infinity, round: [1, expect.any(Number)] });
  expect(piece!.round![1]).toBeGreaterThan(60);
});

test("a piece without its fire is given up, and a broken fire is not asked for twice", async ({ page }) => {
  const names = asked(page), given: string[] = [];
  page.on("requestfailed", (request) => given.push(request.url()));
  let answer = { status: 404, body: "" };
  await page.route("**/fire-*.m4a", (route) => route.fulfill(answer));
  // The piece itself is still on its way.
  await page.route("**/company-*.m4a", () => {});
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Good company").check();
  await expect.poll(() => given.filter((address) => address.includes("company")).length).toBeGreaterThan(0);

  answer = { status: 200, body: "not a sound" };
  await page.keyboard.press("Escape");
  const before = given.length;
  await page.getByRole("heading", { level: 1 }).click();
  await expect.poll(() => given.length).toBeGreaterThan(before);
  names.length = 0;
  await page.getByRole("heading", { level: 1 }).click();
  await page.waitForTimeout(300);
  expect(names).toEqual([]);
  expect(await heard(page)).toEqual([]);
});
