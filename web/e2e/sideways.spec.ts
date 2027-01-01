import { expect, test } from "@playwright/test";
import cis from "../src/words/cis.json" with { type: "json" };
import en from "../src/words/en.json" with { type: "json" };
import uk from "../src/words/uk.json" with { type: "json" };

// Phones held sideways, some of them with the bars of the browser.
for (const [width, height] of [[568, 320], [740, 288], [667, 331], [844, 335], [844, 390], [932, 430]] as const)
  for (const [locale, words] of [["en-US", en], ["uk-UA", uk], ["ru-RU", cis]] as const)
    test.describe(`${width} × ${height}, ${locale}`, () => {
      test.use({ viewport: { width, height }, locale, contextOptions: { reducedMotion: "reduce" } });

      test("the button and then all stones are on the screen of a phone held sideways", async ({ page }) => {
        await page.goto("./");
        await page.evaluate(() => document.fonts.ready);
        const cast = page.getByRole("button", { name: words.cast });
        for (const name of [words.two, words.three, words.one]) {
          await page.getByRole("radio", { name }).check();
          await expect(cast).toBeInViewport({ ratio: 1 });
          const [knob, button] = [await page.locator(".spreads").boundingBox(), await cast.boundingBox()];
          expect(knob!.x + knob!.width).toBeLessThanOrEqual(button!.x + button!.width + 1);
          expect(await page.evaluate(() => scrollY)).toBe(0);
        }

        await cast.click();
        await expect(page.locator(".cast:enabled")).toHaveCount(25);
        const lost = await page.locator(".cast").evaluateAll((stones) => stones.flatMap((stone) => {
          const { left, top, right, bottom } = stone.querySelector(".stone > :first-child")!.getBoundingClientRect();
          const touched = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)?.closest(".cast");
          return left >= 0 && top >= 0 && right <= innerWidth && bottom <= innerHeight && touched === stone ? [] : [stone.ariaLabel];
        }));
        expect(lost).toEqual([]);
      });
    });
