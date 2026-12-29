import { expect, test, type Page } from "@playwright/test";

const slips = (page: Page) => page.getByRole("button", { name: /^Rune \d+$/ });
const rune = (page: Page) => page.getByRole("heading", { level: 1 });

test("the rune of the day stays until midnight, a friend's draw never touches it", async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 31, 22));
  await page.goto("./");
  await page.getByRole("button", { name: "Cast the runes" }).click();
  await expect(slips(page)).toHaveCount(24);
  await slips(page).nth(7).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  const mine = await rune(page).innerText();
  const kept = await page.evaluate(() => JSON.stringify(localStorage));
  expect(kept).toContain(mine.toLowerCase());

  await page.reload();
  await expect(rune(page)).toHaveText(mine);
  await expect(page.getByRole("button")).toHaveCount(1);

  await page.getByRole("button", { name: "Pass to a friend" }).click();
  await slips(page).nth(3).click();
  await expect(page.getByText("Your friend’s rune")).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(localStorage))).toBe(kept);
  await page.getByRole("button", { name: "Back to my rune" }).click();
  await expect(rune(page)).toHaveText(mine);

  // The page stays open past midnight.
  await page.clock.setFixedTime(new Date(2027, 0, 1, 0, 0, 1));
  await expect(page.getByRole("button", { name: "Cast the runes" })).toBeVisible({ timeout: 8000 });
});

test("the keyboard draws, and nothing moves for a person who asked for calm", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("button", { name: "Cast the runes" }).press("Enter");
  await expect(rune(page)).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(slips(page).first()).toBeFocused();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  await page.keyboard.press("Enter");
  await expect(page.getByText("Rune of the day")).toBeVisible();
  await expect(rune(page)).toBeFocused();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});
