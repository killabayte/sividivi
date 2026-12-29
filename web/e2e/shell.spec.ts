import { expect, test } from "@playwright/test";

test("the table opens, fits the phone and asks no other host", async ({ page, baseURL }) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
  page.on("request", (request) => /^(data|blob):/.test(request.url()) || request.url().startsWith(baseURL!) || problems.push(request.url()));

  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Divination" })).toBeVisible();
  await expect(page).toHaveTitle("SiviDivi · Divination");
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.locator(".pouch")).toBeVisible();
  await expect(page.locator(".hero-piece")).toHaveCount(3);
  expect(await page.locator(".linen").evaluate((cloth) => getComputedStyle(cloth, "::after").backgroundImage)).toContain("url(");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(await page.evaluate(() => [...document.fonts].some((font) => font.status === "loaded"))).toBe(true);
  expect(problems).toEqual([]);
});

for (const [locale, title, tag] of [["uk-UA", "Віщування", "uk"], ["ru-RU", "Прорицания", "ru"], ["pl-PL", "Divination", "en"]] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test("the site speaks the language of the browser", async ({ page }) => {
      await page.goto("./");
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("lang", tag);
    });
  });
}

test("a chosen language stays after a reload", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("combobox").getByRole("option")).toHaveText(["English", "Українська", "СНГ"]);
  await page.getByRole("combobox", { name: "Language" }).selectOption("Українська");
  await expect(page).toHaveTitle("SiviDivi · Віщування");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Віщування" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Мова" })).toHaveValue("uk");
});
