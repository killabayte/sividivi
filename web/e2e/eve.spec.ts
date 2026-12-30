import { expect, test } from "@playwright/test";

test("the candle is lit on 31 December and goes out after 14 January, on an open page", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => /candle|mandarin|spruce/.test(request.url()) && asked.push(request.url()));
  await page.clock.install({ time: new Date(2026, 11, 30, 23) });
  await page.goto("./");
  await expect(page.locator(".pouch")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expect(page.locator(".candlelight, .eve")).toHaveCount(0);
  expect(asked).toEqual([]);

  await page.clock.fastForward("01:00:00");
  await expect(page.locator(".candlelight")).toHaveCount(1);
  await expect(page.locator(".still .candle")).toBeVisible();
  await expect.poll(() => new Set(asked).size).toBe(3);
  await expect(page.locator("main").getByRole("button")).toHaveText(["Cast the runes"]);

  await page.clock.setSystemTime(new Date(2027, 0, 14, 23));
  await page.clock.fastForward("24:00:00");
  await expect(page.locator(".candlelight, .eve")).toHaveCount(0);
  await expect(page.locator(".pouch")).toBeVisible();
});

// Othala upside down has the longest sign, the blank rune the longest name.
for (const [width, height, rune, name] of [
  [390, 750, "blank", "The blank rune"], [390, 844, "othala", "Othala"], [768, 1024, "othala", "Othala"], [1440, 900, "othala", "Othala"],
] as const)
  test(`the candle lies on no word of a reading, ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.clock.setFixedTime(new Date(2027, 0, 14, 12));
    await page.addInitScript((rune) => localStorage.setItem("sividivi:1:runes.day", JSON.stringify({ day: "2027-01-14", rune, reversed: rune === "othala", piece: "slate" })), rune);
    await page.goto("./");
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.locator(".reading .eve")).toHaveCount(1);
    const covered = await page.evaluate(() => {
      const words = [...document.querySelectorAll(".reading-head p, .reading h1, article p")].flatMap((words) => {
        const range = document.createRange();
        range.selectNodeContents(words);
        return [...range.getClientRects()];
      });
      // Every thing is round enough, a circle around its middle is nearly all of it.
      return [...document.querySelectorAll(".eve i")].filter((thing) => {
        const { left, top, width, height } = thing.getBoundingClientRect();
        const x = left + width / 2, y = top + height / 2;
        return words.some((word) => Math.hypot(Math.max(word.left - x, 0, x - word.right), Math.max(word.top - y, 0, y - word.bottom)) < Math.min(width, height) / 2);
      }).map(({ className }) => className);
    });
    expect(covered).toEqual([]);
  });
