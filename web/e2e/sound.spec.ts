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
/** Every sound that was started: when its first moment was or would have been on the clock of the page, from when to when on the clock of the sound, how long the file is, and between which seconds it goes round. */
type Heard = { at: number; from: number; to: number; long: number; round?: [number, number] };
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
    const now = this.context.currentTime, from = Math.max(when, now);
    const long = this.buffer!.duration, at = performance.now() + (from - now - offset) * 1000;
    mine.set(this, this.loop ? { at, from, to: Infinity, long, round: [this.loopStart, this.loopEnd] } : { at, from, to: from + long - offset, long });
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
  await button(page, "Music").click();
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
    // Such an old browser lacks this too.
    Object.assign(AbortSignal, { timeout: undefined });
  });
  const names = asked(page);
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  expect(new Set(names)).toEqual(new Set(stones));
  await expect.poll(async () => (await heard(page)).length).toBe(3);
});

test("the music stays after a reload, and it ends soon after it was switched off", async ({ page }) => {
  await page.goto("./");
  await button(page, "Music").click();
  await tune(page, "By the hearth").check();
  await page.reload();
  await button(page, "Music").click();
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
  await button(page, "Music").click();
  await tune(page, "By the hearth").check();
  await expect.poll(() => awake(page)).toBe(true);
  await button(other, "Music").click();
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

test("the stones are always heard, and each lands at a knock", async ({ page }) => {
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
  const file = await page.evaluate(() => performance.getEntriesByType("resource").map(({ name }) => name).find((name) => /fall-[^/]+$/.test(name))!);
  const { began, ends, knocks } = await falling.evaluate(async (cloth, file) => {
    const motions = cloth.getAnimations({ subtree: true });
    await motions[0]!.ready;
    const sound = (await new OfflineAudioContext(1, 1, 48000).decodeAudioData(await (await fetch(file)).arrayBuffer())).getChannelData(0);
    return {
      began: Number(motions[0]!.startTime),
      ends: Math.max(...motions.map((motion) => Number(motion.effect!.getComputedTiming().endTime))),
      // How loud the sound is when a stone touches the cloth, 350 ms after its own start.
      knocks: motions.map((motion) => Number(motion.effect!.getTiming().delay) + 350).sort((a, b) => a - b)
        .map((at) => ({ at, loud: Math.max(...sound.slice((at - 30) * 48, (at + 30) * 48).map(Math.abs)) })),
    };
  }, file);
  // The test has read the file itself.
  expect(names.splice(0)).toEqual(["fall"]);
  await button(page, "Rune 8").click();
  await expect.poll(async () => (await heard(page)).length).toBe(3);
  const [fall, touch, laid] = await heard(page);
  expect(knocks).toHaveLength(25);
  expect(knocks.filter(({ loud }) => loud < 0.02)).toEqual([]);
  expect(new Set(knocks.map(({ at }) => at)).size).toBeGreaterThan(12);
  expect(knocks[0]!.at).toBeLessThan(450);
  expect(knocks[24]!.at).toBeGreaterThan(1700);
  expect(Math.abs(ends - fall!.long * 1000)).toBeLessThan(150);
  expect(Math.abs(began - fall!.at)).toBeLessThan(300);
  expect(laid!.at - touch!.at).toBeGreaterThan(1300);
  // The host learns nothing about the draw: both the stone and the wood were there before it.
  expect(names).toEqual([]);
});

test("a sound that can't be loaded stops nothing", async ({ page }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  await page.route("**/*.m4a", (route) => route.abort());
  await page.goto("./");
  await button(page, "Music").click();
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
  await button(page, "Music").click();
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
  await button(page, "Music").click();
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

test("whoever leaves while the stones fall hears them no longer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await withoutMusic(page);
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => {
    const { heard } = window as unknown as { heard: Heard[] };
    const watch = setInterval(() => {
      if (!heard.length) return;
      clearInterval(watch);
      setTimeout(() => (location.hash = "#/about"), 200);
    }, 20);
  });
  await button(page, "Cast the runes").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About SiviDivi");
  const [fall, ...more] = await heard(page);
  expect(fall!.to - fall!.from).toBeLessThan(fall!.long - 0.3);
  expect(more).toEqual([]);
});

test("without motion the stones lie there at once, with one short knock", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await withoutMusic(page);
  await page.goto("./");
  await page.waitForLoadState("networkidle");
  await button(page, "Cast the runes").click();
  await expect(button(page, "Rune 8")).toBeEnabled();
  const [knock, ...more] = await heard(page);
  expect(knock!.long).toBeLessThan(1);
  expect(more).toEqual([]);
});

test("a tune goes on fading when the next choice comes at once", async ({ page }) => {
  await page.addInitScript(() => {
    const { disconnect } = AudioNode.prototype, cut: number[] = [];
    AudioNode.prototype.disconnect = function () {
      if (this instanceof GainNode) cut.push(this.context.currentTime);
      (disconnect as () => void).call(this);
    };
    Object.assign(window, { cut });
  });
  // The second tune is still on its way.
  await page.route("**/hearth-*.m4a", () => {});
  await page.goto("./");
  await button(page, "Music").click();
  await expect.poll(async () => (await heard(page)).length).toBe(2);
  await tune(page, "By the hearth").check();
  await tune(page, "No music").check();
  const [fire] = await heard(page);
  // First goes the tune that never came, then the road, when it is over.
  await expect.poll(() => page.evaluate(() => (window as unknown as { cut: number[] }).cut.length)).toBe(2);
  const cut = await page.evaluate(() => (window as unknown as { cut: number[] }).cut);
  expect(cut[1]).toBeGreaterThanOrEqual(fire!.to);
});
