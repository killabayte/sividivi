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

test.beforeEach(({ page }) => page.addInitScript(() => {
  const heard: [seconds: number, wait: number][] = [];
  Object.assign(window, { heard });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
    heard.push([this.buffer!.duration, when - this.context.currentTime]);
    start.call(this, when, offset);
  };
}));
const heard = (page: Page) => page.evaluate(() => (window as unknown as { heard: [number, number][] }).heard);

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

test("the music and the stones are switched on independently and stay after a reload", async ({ page }) => {
  const names = asked(page);
  await page.goto("./");
  await button(page, "Sound").click();
  await tune(page, "Old tavern").check();
  await expect.poll(async () => (await heard(page)).length).toBe(1);
  expect(names).toEqual(["oldTavern"]);

  await tune(page, "No music").check();
  await box(page).check();
  await page.reload();
  await button(page, "Sound").click();
  await expect(tune(page, "No music")).toBeChecked();
  await expect(box(page)).toBeChecked();
  await page.keyboard.press("Escape");
  await expect(box(page)).toBeHidden();
  await page.waitForLoadState("networkidle");
  // The host learns nothing about the draw: the sounds of stone and of wood are there before it.
  expect(new Set(names)).toEqual(new Set(["oldTavern", "fall", "touch", "stone", "wood"]));

  await button(page, "Cast the runes").click();
  await expect.poll(async () => (await heard(page)).length).toBe(1);
  await button(page, "Rune 8").click();
  await expect.poll(async () => (await heard(page)).length).toBe(3);
  const [, touch, laid] = await heard(page);
  expect(touch![1]).toBeLessThan(0.1);
  expect(laid![1]).toBeGreaterThan(1.3);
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
