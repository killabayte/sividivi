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

for (const part of ["", "biorhythms/", "changes/"]) test(`a messenger finds the picture of the link, and a phone its icons: /${part}`, async ({ page, context, baseURL }) => {
  await page.goto(`./${part}`);
  const said = (name: string) => page.locator(`meta[property="${name}"]`).getAttribute("content");
  /** The width and the height of a picture, loaded by the page under its own policy. */
  const size = (address: string) => page.evaluate(async (address) => {
    const picture = new Image();
    picture.src = address;
    await picture.decode();
    return `${picture.naturalWidth}x${picture.naturalHeight}`;
  }, address);

  // The address of the site is written here a second time on purpose: a messenger has no other way to the picture.
  const home = "https://killabayte.github.io/sividivi/", picture = (await said("og:image"))!;
  expect(await said("og:url")).toBe(home + part);
  expect(picture).toContain(home + part);
  expect(await size(picture.replace(home, baseURL!))).toBe(`${await said("og:image:width")}x${await said("og:image:height")}`);

  expect(await size((await page.locator('link[rel="apple-touch-icon"]').getAttribute("href"))!)).toBe("180x180");
  const { url, data, errors } = await (await context.newCDPSession(page)).send("Page.getAppManifest");
  expect(errors).toEqual([]);
  const { start_url, icons } = JSON.parse(data!) as { start_url: string; icons: { src: string; sizes: string }[] };
  expect(new URL(start_url, url).href).toBe(new URL("./", page.url()).href);
  expect(new Set(icons.map(({ sizes }) => sizes))).toEqual(new Set(["192x192", "512x512"]));
  for (const { src, sizes } of icons) expect(await size(new URL(src, url).href)).toBe(sizes);
});

for (const [width, height] of [[1440, 820], [1024, 768], [844, 390], [390, 844], [320, 568]] as const) {
  test(`nothing in the header jumps on the way to another page: ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const upright = width < 761 && height > width;
    /** The one link to `other`, the last of them, stands above on a wide window and below on an upright phone. */
    const way = async (other: string) => {
      const link = page.getByRole("link", { name: other, exact: true });
      await expect(link).toHaveCount(1);
      expect(await link.evaluate((link) => Boolean(link.closest(".head")))).toBe(!upright);
      const { x, y, width, height } = (await link.boundingBox())!;
      return upright ? [] : [x + width, y, height];
    };
    const header = async (address: string, other: string) => {
      await page.goto(address);
      await page.evaluate(() => document.fonts.ready);
      const parts = await page.evaluate(() => [".brand", ".brand img", ".note", ".note svg", ".language", ".language svg", ".language select"].map((part) => {
        const { x, y, width, height } = document.querySelector(`.head ${part}`)!.getBoundingClientRect();
        return [part, x, y, width, height].join(" ");
      }));
      return [...parts, ...(await way(other))];
    };
    const runes = await header("", "Book of Changes");
    expect(await header("biorhythms/", "Book of Changes")).toEqual(runes);
    await page.evaluate(() => localStorage.setItem("sividivi:1:birth", '"1991-09-25"'));
    expect(await header("biorhythms/", "Book of Changes")).toEqual(runes);
    await expect(page.locator(".has-date")).toHaveCount(1);
    expect(await header("#/about", "Book of Changes")).toEqual(runes);
    expect(await header("changes/", "Biorhythms")).toEqual(runes);
  });
}
