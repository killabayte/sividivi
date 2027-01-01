import { expect, test, type Page } from "@playwright/test";
import cis from "../src/words/cis.json" with { type: "json" };
import en from "../src/words/en.json" with { type: "json" };
import uk from "../src/words/uk.json" with { type: "json" };

/** The camera, the round corners and the bar below take their part of the screen. */
const none = { top: 0, left: 0, right: 0, bottom: 0 }, camera = { top: 0, left: 59, right: 59, bottom: 21 };

/** The stones that are not wholly on the free part of the screen or not under the finger that points at them. */
const lost = (page: Page, free: typeof none) => page.locator(".cast").evaluateAll((stones, free) => stones.flatMap((stone) => {
  const { left, top, right, bottom } = stone.querySelector(".stone > :first-child")!.getBoundingClientRect();
  const touched = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)?.closest(".cast");
  const seen = left >= free.left && top >= free.top && right <= innerWidth - free.right && bottom <= innerHeight - free.bottom;
  return seen && touched === stone ? [] : [stone.ariaLabel];
}), free);

// Phones held sideways, some of them with the bars of the browser.
for (const [width, height, edges] of [[568, 320, none], [740, 288, none], [740, 288, camera], [667, 331, none], [844, 335, camera], [844, 390, none], [932, 430, camera]] as const)
  for (const [locale, words] of [["en-US", en], ["uk-UA", uk], ["ru-RU", cis]] as const)
    test.describe(`${width} × ${height}${edges === camera ? " with a camera" : ""}, ${locale}`, () => {
      test.use({ viewport: { width, height }, locale, contextOptions: { reducedMotion: "reduce" } });

      test("the button and then all stones are on the screen of a phone held sideways", async ({ page, context }) => {
        await (await context.newCDPSession(page)).send("Emulation.setSafeAreaInsetsOverride", { insets: edges });
        for (const name of [words.two, words.three, words.one]) {
          await page.goto("./");
          await page.evaluate(() => document.fonts.ready);
          await page.getByRole("radio", { name }).check();
          const button = page.getByRole("button", { name: words.cast });
          const [knob, cast] = [(await page.locator(".spreads").boundingBox())!, (await button.boundingBox())!];
          expect(await page.evaluate(() => scrollY)).toBe(0);
          expect(cast.y + cast.height).toBeLessThanOrEqual(height - edges.bottom);
          expect(cast.x + cast.width).toBeLessThanOrEqual(width - edges.right);
          expect(knob.x + knob.width).toBeLessThanOrEqual(cast.x + cast.width + 1);
          await button.click();
          await expect(page.locator(".cast:enabled")).toHaveCount(25);
          expect(await lost(page, edges)).toEqual([]);
        }
      });
    });

test.describe("on a phone held sideways", () => {
  test.use({ viewport: { width: 844, height: 390 } });

  test("a single stone rises to the middle of the screen, where its reading begins", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("button", { name: en.cast }).click();
    await page.getByRole("button", { name: `${en.runeLabel} 1`, exact: true }).click();
    const middle = await page.locator(".picked").evaluate((stone) => {
      for (const motion of stone.getAnimations({ subtree: true })) {
        motion.pause();
        motion.currentTime = Number(motion.effect!.getComputedTiming().endTime) - 1;
      }
      const { x, width } = stone.querySelector(".lift")!.getBoundingClientRect();
      return x + width / 2;
    });
    expect(Math.abs(middle - 422)).toBeLessThan(5);
  });

  test("the New Year candle leaves the links free in every language", async ({ page }) => {
    await page.clock.setFixedTime(new Date(2027, 0, 1, 12));
    for (const [width, height] of [[667, 331], [740, 288], [844, 335], [932, 430]] as const) {
      await page.setViewportSize({ width, height });
      for (const language of ["English", "Українська", "СНГ"]) {
        await page.goto("./");
        await page.getByRole("combobox").selectOption(language);
        await page.evaluate(() => document.fonts.ready);
        const [candle, links] = [(await page.locator(".still .candle").boundingBox())!, (await page.locator(".head .others").boundingBox())!];
        expect(candle.y >= links.y + 34 || candle.x + candle.width <= links.x).toBe(true);
      }
    }
  });
});
