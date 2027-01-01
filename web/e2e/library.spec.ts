import { expect, test, type Page } from "@playwright/test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import uk from "../src/runes/uk.json" with { type: "json" };
import { ids, type Rune, type Text } from "../src/runes/runes.ts";
import cisWords from "../src/words/cis.json" with { type: "json" };
import enWords from "../src/words/en.json" with { type: "json" };
import ukWords from "../src/words/uk.json" with { type: "json" };
import { listen } from "./listen.ts";

const all = (page: Page) => page.locator("main.library a[href^='#/runes/']");
const name = (page: Page) => page.getByRole("heading", { level: 1 });
const books: [string, typeof enWords, Record<Rune, Text>][] = [["en-US", enWords, en], ["uk-UA", ukWords, uk], ["ru-RU", cisWords, cis]];

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

for (const [locale, words, texts] of books)
  test.describe(locale, () => {
    test.use({ locale });
    test("every rune opens with its own legend, and fifteen tell another one when they are turned", async ({ page }) => {
      await page.goto("./");
      await page.getByRole("link", { name: words.library }).click();
      await expect(page).toHaveTitle(`SiviDivi · ${words.library}`);
      await expect(all(page)).toHaveText(ids.map((id) => texts[id].name));
      expect(await all(page).evaluateAll((links) => links.map((link) => link.getAttribute("href")))).toEqual(ids.map((id) => `#/runes/${id}`));
      const button = page.getByRole("button", { name: words.turn });
      const reads = async ({ sign, legend, source }: Pick<Text, "sign" | "legend" | "source">, origin: string) => {
        await expect(name(page).locator("xpath=following-sibling::p")).toHaveText(sign);
        await expect(page.locator("article > p")).toHaveText(legend.split("\n\n"));
        await expect(page.locator("details > p")).toHaveText([origin, source || words.ours]);
        await expect(page.locator(".closing")).toHaveCount(0);
      };
      let turned = 0;
      for (const id of ids) {
        const text = texts[id];
        await page.goto(`./#/runes/${id}`);
        await expect(name(page)).toHaveText(text.name);
        await reads(text, text.origin);
        await expect(button).toHaveCount(text.reversed ? 1 : 0);
        if (!text.reversed) continue;
        turned++;
        await expect(button).toHaveAttribute("aria-pressed", "false");
        await button.click();
        await expect(page).toHaveURL(new RegExp(`#/runes/${id}/reversed$`));
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await reads(text.reversed, text.origin);
      }
      expect(turned).toBe(15);
    });
  });

test("the keys lead from rune to rune, and the way back ends at the stone one was reading", async ({ page }) => {
  await page.goto("./#/runes");
  await page.getByRole("link", { name: "Raido" }).click();
  await expect(name(page)).toHaveText("Raido");
  await page.keyboard.press("ArrowRight");
  await expect(name(page)).toHaveText("Kenaz");
  await page.keyboard.press("ArrowLeft");
  await expect(name(page)).toHaveText("Raido");
  await page.keyboard.press("ArrowLeft");
  await expect(name(page)).toHaveText("Ansuz");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Ansuz" })).toBeFocused();
  await expect(page.getByRole("link", { name: "Ansuz" })).toBeInViewport();
  await page.goBack();
  await expect(name(page)).toHaveText("Ansuz");
});

test("an address leads to one side of a rune, and a wrong one to all of them", async ({ page }) => {
  await page.goto("./#/runes/othala/reversed");
  await expect(name(page)).toHaveText("Othala reversed");
  // Isa looks the same either way up.
  await page.goto("./#/runes/isa/reversed");
  await expect(name(page)).toHaveText("Isa");
  await page.goto("./#/runes/nonsense");
  await expect(name(page)).toHaveText("All runes");
});

test("a look into the library disturbs neither the open cloth nor the rune of the day", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Cast the runes" }).click();
  await page.goto("./#/runes/fehu");
  await expect(name(page)).toHaveText("Fehu");
  await page.goBack();
  await page.getByRole("button", { name: "Rune 8", exact: true }).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
  const mine = await name(page).innerText();
  await page.getByRole("link", { name: "All runes" }).click();
  await expect(all(page)).toHaveCount(25);
  await page.goBack();
  await expect(name(page)).toHaveText(mine);
});

test("the host can't tell which rune is read", async ({ browser, baseURL }) => {
  const traces = await Promise.all(["uruz", "fehu/reversed", "isa", "blank"].map(async (side) => {
    const context = await browser.newContext({ baseURL: baseURL!, locale: "en-US", reducedMotion: "reduce" });
    const page = await context.newPage(), stones = listen(page), asked = new Set<string>();
    page.on("request", (request) => {
      if (!/^(data|blob):/.test(request.url())) asked.add([request.method(), request.url(), request.postData(), JSON.stringify(request.headers())].join(" "));
    });
    await page.goto(`./#/runes/${side}`);
    await expect(name(page)).toBeVisible();
    await page.waitForLoadState("networkidle");
    const steps = [[...asked].sort()];
    const turn = page.getByRole("button", { name: "Turn the stone" });
    if (await turn.count()) await turn.click();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("link", { name: "All runes" }).first().click();
    await expect(all(page)).toHaveCount(25);
    await page.waitForLoadState("networkidle");
    steps.push([...asked].sort());
    await context.close();
    return { stones, steps };
  }));
  // All 26 finds and 39 carvings, each once.
  expect(traces[0]!.stones).toHaveLength(65);
  for (const trace of traces) expect(trace).toEqual(traces[0]);
});

test("a key pressed the moment a rune opens leads to the next one", async ({ page }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, watch) => {
      if (!document.querySelector(".entry")) return;
      watch.disconnect();
      dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", cancelable: true }));
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("./#/runes/fehu");
  await expect(page).toHaveURL(/#\/runes\/uruz$/);
  await expect(name(page)).toHaveText("Uruz");
});

test("two quick touches turn the stone and turn it back", async ({ page }) => {
  await page.goto("./#/runes/fehu");
  const turn = page.getByRole("button", { name: "Turn the stone" });
  await turn.evaluate((button: HTMLElement) => (button.click(), button.click()));
  await expect(page).toHaveURL(/#\/runes\/fehu$/);
  await turn.evaluate((button: HTMLElement) => (button.click(), button.click(), button.click()));
  await expect(name(page)).toHaveText("Fehu reversed");
  await expect(turn).toHaveAttribute("aria-pressed", "true");
  await turn.evaluate((button: HTMLElement) => (button.click(), button.click(), button.click()));
  await expect(name(page)).toHaveText("Fehu");
  await expect(turn).toHaveAttribute("aria-pressed", "false");
});

test("midnight takes nothing from a person who reads", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 30, 23) });
  await page.goto("./#/runes/fehu");
  await page.locator("summary").click();
  // The candle of the holidays shows that the page has heard of the new day.
  await page.clock.fastForward("02:00:00");
  await expect(page.locator(".candlelight")).toBeAttached();
  await expect(page.locator("summary")).toBeFocused();
  await expect(page.locator("details")).toHaveAttribute("open");
});

test("a find whose other carving does not come is there all the same", async ({ page }) => {
  await page.route(/fehu-reversed/, (route) => route.abort());
  await page.goto("./#/runes/fehu/reversed");
  await expect(name(page)).toHaveText("Fehu reversed");
  await expect(page.locator(".turn .late")).toHaveCount(0);
  expect(await page.locator(".turn canvas").first().evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(500);
});

for (const [width, height, locale] of [[320, 568, "uk-UA"], [390, 844, "ru-RU"], [768, 1024, "uk-UA"], [844, 390, "en-US"], [1440, 820, "ru-RU"]] as const)
  test.describe(`${width} × ${height}`, () => {
    test.use({ locale, viewport: { width, height } });
    test("no name lies on another one or on a stone, and nothing is wider than the page", async ({ page }) => {
      await page.goto("./#/runes");
      await expect(page.locator(".library canvas")).toHaveCount(24);
      await expect(page.locator(".library .late")).toHaveCount(0);
      expect(await all(page).evaluateAll((links) => {
        const finds = links.map((link) => {
          const range = document.createRange();
          range.selectNodeContents(link.lastChild!);
          return { name: link.textContent, text: range.getBoundingClientRect(), stone: link.querySelector(".stone")!.getBoundingClientRect() };
        });
        const meet = (a: DOMRect, b: DOMRect) =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3;
        return finds.flatMap((one) => finds.filter((other) => other !== one && (meet(one.text, other.text) || meet(one.text, other.stone))).map((other) => `${one.name} on ${other.name}`));
      })).toEqual([]);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      expect(await wide()).toBe(0);
      // Beside Othala stands the longest name, the blank rune.
      await page.goto("./#/runes/othala");
      await expect(page.locator(".neighbours a").last()).toBeAttached();
      expect(await wide()).toBe(0);
      expect(await page.locator(".study .neighbours a").evaluateAll((links) => links.filter((link) => link.scrollWidth > link.clientWidth || link.getClientRects()[0]!.height > 46).length)).toBe(0);
    });
  });

test("a turned stone is still lit from the upper left", async ({ page }) => {
  await page.goto("./#/runes/fehu");
  await expect(page.locator(".turn .late")).toHaveCount(0);
  /** How much lighter the upper left of the lying stone is than its lower right. */
  const lit = async () => {
    const picture = (await page.locator(".held").screenshot()).toString("base64");
    return page.evaluate(async (picture) => {
      const img = Object.assign(new Image(), { src: `data:image/png;base64,${picture}` });
      await img.decode();
      const { width: w, height: h } = img, c = Object.assign(document.createElement("canvas"), { width: w, height: h }).getContext("2d")!;
      c.drawImage(img, 0, 0);
      const mean = (x: number, y: number) => {
        const { data } = c.getImageData(x * w, y * h, 0.12 * w, 0.12 * h);
        return data.reduce((sum, value, i) => sum + (i % 4 === 3 ? 0 : value), 0) / (0.75 * data.length);
      };
      return mean(0.24, 0.2) - mean(0.66, 0.72);
    }, picture);
  };
  await expect.poll(lit).toBeGreaterThan(10);
  await page.getByRole("button", { name: "Turn the stone" }).click();
  await expect(name(page)).toHaveText("Fehu reversed");
  await expect.poll(lit).toBeGreaterThan(10);
});
