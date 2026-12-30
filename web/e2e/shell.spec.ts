import { expect, test } from "@playwright/test";

// A reader of Polish gets English.
for (const [locale, title, tag] of [["en-US", "Divination", "en"], ["uk-UA", "Віщування", "uk"], ["ru-RU", "Прорицания", "ru"], ["pl-PL", "Divination", "en"]] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test("the table opens, fits the phone and asks no other host", async ({ page, baseURL }) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(String(error)));
      page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
      page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
      page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
      page.on("request", (request) => /^(data|blob):/.test(request.url()) || request.url().startsWith(baseURL!) || problems.push(request.url()));

      await page.goto("./");
      await expect(page.getByRole("heading", { name: title })).toBeVisible();
      await expect(page).toHaveTitle(`SiviDivi · ${title}`);
      await expect(page.locator("html")).toHaveAttribute("lang", tag);
      await expect(page.getByRole("navigation")).toHaveCount(0);
      await expect(page.locator(".pouch")).toBeVisible();
      await expect(page.locator(".hero-piece")).toHaveCount(3);
      expect(await page.locator(".linen").evaluate((cloth) => getComputedStyle(cloth, "::after").backgroundImage)).toContain("url(");
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.evaluate(() => [...document.fonts].some((font) => font.status === "loaded"))).toBe(true);
      expect(problems).toEqual([]);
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

test("a messenger finds the picture of the link, and a phone its icon", async ({ page, request, baseURL }) => {
  await page.goto("./");
  const said = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute("content");
  /** The width and the height of a picture that the site really serves. */
  const size = (address: string) => page.evaluate(async (address) => {
    const picture = await createImageBitmap(await (await fetch(address)).blob());
    return `${picture.width}x${picture.height}`;
  }, address);

  const home = (await said("og:url"))!, picture = (await said("og:image"))!;
  expect(home).toMatch(/^https:.*\/$/);
  expect(picture.startsWith(home)).toBe(true);
  expect(await size(picture.replace(home, baseURL!))).toBe(`${await said("og:image:width")}x${await said("og:image:height")}`);

  expect(await size((await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!)).toBe("180x180");
  const manifest = await page.locator('link[rel="manifest"]').evaluate((link: HTMLLinkElement) => link.href);
  const { start_url, icons } = await (await request.get(manifest)).json() as { start_url: string; icons: { src: string; sizes: string }[] };
  expect(new URL(start_url, manifest).href).toBe(new URL("./", page.url()).href);
  for (const { src, sizes } of icons) expect(await size(new URL(src, manifest).href)).toBe(sizes);
});
