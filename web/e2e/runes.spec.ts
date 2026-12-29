import { expect, test, type Page } from "@playwright/test";
import en from "../src/runes/en.json" with { type: "json" };

const button = (page: Page, name: string) => page.getByRole("button", { name });
const stone = (page: Page, number: number) => page.getByRole("button", { name: `Rune ${number}`, exact: true });
const rune = (page: Page) => page.getByRole("heading", { level: 1 });
const kept = (page: Page) => page.evaluate(() => localStorage.getItem("sividivi:1:runes.day"));

/**
 * With nothing but ones the first stone keeps the first rune, Fehu, and every stone that can lies upside down. A page that
 * already has a rune gets nothing but zeros: then every stone would lie upright.
 */
const upsideDown = (page: Page) =>
  page.addInitScript(() => {
    const one = Number(localStorage.getItem("sividivi:1:runes.day") === null);
    crypto.getRandomValues = (values) => (new Uint8Array(values!.buffer).forEach((_, i, all) => (all[i] = i % 4 ? 0 : one)), values);
  });

// An ordinary day: from 31 December to 14 January the table looks different.
test.beforeEach(({ page }) => page.clock.setFixedTime(new Date(2026, 10, 15, 12)));

test("the stone you touch is the stone you get", async ({ page }) => {
  // With nothing but zeros the shuffle moves every rune one place back: stone 8 holds the ninth rune.
  await page.addInitScript(() => (crypto.getRandomValues = (values) => values));
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await expect(page.locator(".cast")).toHaveCount(25);
  const bare = (await stone(page, 8).locator("img").getAttribute("src"))!;
  await stone(page, 8).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(rune(page)).toHaveText("Hagalaz");
  // It is the same stone, only with a carving inside.
  const changed = () => page.locator(".specimen canvas").evaluate(async (carved: HTMLCanvasElement, src) => {
    const img = Object.assign(new Image(), { src });
    await img.decode();
    if (carved.width !== img.naturalWidth || carved.height !== img.naturalHeight) return 0;
    const back = document.createElement("canvas");
    [back.width, back.height] = [carved.width, carved.height];
    back.getContext("2d")!.drawImage(img, 0, 0);
    const [a, b] = [carved, back].map((one) => one.getContext("2d")!.getImageData(0, 0, one.width, one.height).data);
    return a!.reduce((sum, value, i) => sum + Number(Math.abs(value - b![i]!) > 24), 0) / a!.length;
  }, bare);
  await expect.poll(changed).toBeGreaterThan(0.03);
  expect(await changed()).toBeLessThan(0.3);
});

test("a rune can fall upside down, and it stays so in every tab", async ({ page, context }) => {
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date(2026, 10, 15, 12));
  await upsideDown(page);
  // Here every stone would fall upright.
  await other.addInitScript(() => (crypto.getRandomValues = (values) => values));
  for (const tab of [page, other]) {
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.goto("./");
    await button(tab, "Cast the runes").click();
    await expect(stone(tab, 1)).toBeEnabled();
  }
  await page.bringToFront();
  await stone(page, 1).click();
  await expect(rune(page)).toHaveText("Fehu");
  expect(JSON.parse((await kept(page))!)).toMatchObject({ rune: "fehu", reversed: true });
  await other.bringToFront();
  await stone(other, 3).click();
  for (const tab of [page, other, page, other]) {
    await expect(rune(tab)).toHaveText("Fehu");
    await expect(rune(tab)).toHaveAccessibleDescription("Rune of the day, reversed");
    await expect(tab.locator(".closing")).toHaveText(en.fehu.reversed.now);
    await tab.reload();
  }
});

test("the rune stays until midnight, a friend's draw never touches it", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 30, 22) });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await stone(page, 8).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  const mine = await rune(page).innerText();
  const before = await kept(page);
  await page.reload();
  await expect(rune(page)).toHaveText(mine);
  await expect(page.getByRole("button")).toHaveText([/the picture$/, "Let a friend draw"]);

  await button(page, "Let a friend draw").click();
  await stone(page, 4).click();
  await expect(page.getByText("Your friend’s rune")).toBeVisible();
  expect(await kept(page)).toBe(before);
  await button(page, "Back to my rune").click();
  await expect(rune(page)).toHaveText(mine);

  // Midnight comes while a friend is reading. Only the next draw writes over the old rune.
  await button(page, "Let a friend draw").click();
  await stone(page, 5).click();
  await expect(page.getByText("Your friend’s rune")).toBeVisible();
  await page.clock.fastForward("02:00:00");
  await expect(button(page, "Cast the runes")).toBeVisible();
  expect(await kept(page)).toBe(before);

  await button(page, "Cast the runes").click();
  await stone(page, 9).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  const next = await rune(page).innerText();
  expect(await kept(page)).toContain("2026-12-01");
  await page.reload();
  await expect(rune(page)).toHaveText(next);
});

test("midnight clears an open cloth and a turning stone", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 30, 23) });
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await expect(stone(page, 1)).toBeEnabled();
  await page.clock.fastForward("01:00:00");
  await button(page, "Cast the runes").click();
  await stone(page, 1).click();
  await page.clock.fastForward("24:00:00");
  await expect(button(page, "Cast the runes")).toBeVisible();
});

test("two tabs give one rune", async ({ page, context }) => {
  const other = await context.newPage();
  for (const tab of [page, other]) {
    await tab.goto("./");
    await button(tab, "Cast the runes").click();
    await expect(stone(tab, 1)).toBeEnabled();
  }
  await page.bringToFront();
  await stone(page, 2).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  const mine = await rune(page).innerText();
  await other.bringToFront();
  await stone(other, 3).click();
  for (const tab of [other, page]) {
    await expect(rune(tab)).toHaveText(mine);
    await tab.reload();
    await expect(rune(tab)).toHaveText(mine);
  }
});

test("the keyboard draws, and nothing moves for a person who asked for calm", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await button(page, "Cast the runes").press("Enter");
  await expect(rune(page)).toBeFocused();
  await expect(stone(page, 1)).toBeEnabled();
  await page.keyboard.press("Tab");
  await expect(stone(page, 1)).toBeFocused();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(rune(page)).toBeFocused();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("calm asked for in the middle of the turn still leads to the reading", async ({ page }) => {
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await expect(page.locator(".cast:disabled")).toHaveCount(25);
  await stone(page, 6).click();
  await expect(page.locator(".cast:disabled")).toHaveCount(25);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(rune(page)).toBeFocused();
  await button(page, "Let a friend draw").click();
  await expect(stone(page, 1)).toBeEnabled();
});

test("stones that have landed and a reading that has come never move again", async ({ page }) => {
  const moving = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => done(document.getAnimations().length))));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await expect(stone(page, 1)).toBeEnabled();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  expect(await moving()).toBe(0);
  await expect(page.locator(".cast:enabled")).toHaveCount(25);
  await stone(page, 10).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(page.locator(".fresh")).toHaveCount(0);
  await button(page, "Let a friend draw").focus();
  await rune(page).focus();
  expect(await moving()).toBe(0);
});
