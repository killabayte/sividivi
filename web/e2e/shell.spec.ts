import { expect, test } from "@playwright/test";

test("the table opens, fits the phone and asks no other host", async ({ page, baseURL }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
  page.on("request", (request) => /^(data|blob):/.test(request.url()) || request.url().startsWith(baseURL!) || problems.push(request.url()));

  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Прорицания" })).toBeVisible();
  await expect(page).toHaveTitle("SiviDivi · Прорицания");
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.locator(".pouch")).toBeVisible();
  await expect(page.locator(".hero-piece")).toHaveCount(3);
  expect(await page.locator(".linen").evaluate((cloth) => getComputedStyle(cloth, "::after").backgroundImage)).toContain("url(");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => [...document.fonts].some((font) => font.status === "loaded"))).toBe(true);
  expect(problems).toEqual([]);
});
