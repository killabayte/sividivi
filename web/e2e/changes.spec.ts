import { expect, test, type Page } from "@playwright/test";

const day = new Date("2026-12-31T12:00:00");
/** The coins fall so that the six lines count what is asked for, from the bottom up. */
const lines = (page: Page, sums: string) => page.addInitScript((sums) => {
  const real = crypto.getRandomValues.bind(crypto);
  let thrown = 0;
  crypto.getRandomValues = ((bytes: Uint8Array<ArrayBuffer>) => {
    real(bytes);
    if (bytes.length !== 3) return bytes;
    const threes = Number(sums[thrown++]) - 6;
    bytes.forEach((byte, i) => (bytes[i] = (byte & 254) + Number(i < threes)));
    return bytes;
  }) as typeof crypto.getRandomValues;
}, sums);
const answer = (page: Page) => page.locator("#answer-title");
/** Six throws and the sheet, all with one key. */
async function consult(page: Page) {
  const toss = page.locator("#throw");
  for (let i = 0; i < 6; i++) {
    await expect(toss).not.toHaveAttribute("aria-disabled", "true");
    await page.keyboard.press("Enter");
    await expect(page.locator("#source .line:not(.pending)")).toHaveCount(i + 1);
  }
  await expect(page.locator("#unfold")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(answer(page)).toBeFocused();
}
const watched = (page: Page, site: string) => {
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
  page.on("request", (request) => /^(data|blob):/.test(request.url()) || request.url().startsWith(site) || problems.push(request.url()));
  return problems;
};
test.beforeEach(({ page }) => page.clock.setFixedTime(day));

for (const [locale, title, sign, difference, place] of [
  ["en-US", "Book of Changes", "1. Heaven", "The second and fourth lines from the bottom change. Read both.", "In the book: 1. Heaven, fourth line"],
  ["uk-UA", "Книга змін", "1. Небо", "Змінюються друга та четверта лінії знизу. Читаємо обидві.", "У книзі: 1. Небо, четверта лінія"],
  ["ru-RU", "Книга перемен", "1. Небо", "Меняются вторая и четвёртая черты снизу. Читаем обе.", "В книге: 1. Небо, четвёртая черта"],
] as const) test.describe(locale, () => {
  test.use({ locale, reducedMotion: "reduce" });
  test("six throws give two places of the book, once a day", async ({ page, baseURL }) => {
    const problems = watched(page, baseURL!), fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    await lines(page, "797977");
    await page.goto("changes/");
    await expect(page).toHaveTitle(`SiviDivi · ${title}`);
    expect(await fits()).toBe(true);
    await consult(page);
    await expect(page).toHaveTitle(`SiviDivi · ${sign}`);
    await expect(page.locator(".reading .difference")).toHaveText(difference);
    await expect(page.locator('[data-of="0"][data-field="place"]')).toHaveText(place);
    await expect(page.locator(".reading .original")).toHaveText("或躍在淵，无咎。");
    for (const part of await page.locator("[data-field]").all()) await expect(part).toHaveText(/\S{3}/);
    await expect(page.locator(".method li")).toHaveCount(6);
    expect(await fits()).toBe(true);

    const told = await page.locator("#answer").textContent();
    await page.reload();
    await expect(answer(page)).toBeVisible();
    await expect(page.locator("#throw")).toBeHidden();
    await expect(page.locator("#answer")).toHaveText(told!);
    await page.clock.setFixedTime(new Date("2027-01-01T09:00:00"));
    await page.reload();
    await expect(page.locator("#throw")).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test("the coins follow the hand, the brush writes, the corner turns the sheet", async ({ page, baseURL }) => {
  // Six throws with all their motion take 18 seconds on a fast computer.
  test.slow();
  const problems = watched(page, baseURL!);
  await lines(page, "777777");
  await page.goto("changes/");
  const toss = page.locator("#throw");
  for (let i = 0; i < 6; i++) {
    const box = (await page.locator(".swash").boundingBox())!, x = box.x + box.width / 2, y = box.y - 60;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y + 10, { steps: 4 });
    await page.mouse.up();
    await expect(page.locator("#source .line:not(.pending)")).toHaveCount(i + 1);
    if (i < 5) await expect(toss).toHaveAttribute("aria-disabled", "false");
    if (i === 4) await expect(page.locator("#hint")).toHaveText("Heaven or Resolve?");
  }
  const sheet = page.locator("#unfold");
  await expect(sheet).toBeFocused();
  const box = (await sheet.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + box.height - 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width, box.y + box.height - 40, { steps: 6 });
  await page.mouse.up();
  await expect(answer(page)).toBeFocused();
  await expect(page.locator(".reading .name.first")).toHaveText("1. Heaven");
  await expect(page.locator(".additional")).toBeHidden();
  expect(problems).toEqual([]);
});

test.describe("without motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("the host can't tell the answer from what the page asks for", async ({ context }) => {
    const asked = await Promise.all(["777777", "666666"].map(async (sums) => {
      const page = await context.browser()!.newPage({ reducedMotion: "reduce" }), urls = new Set<string>();
      page.on("request", (request) => urls.add(request.url()));
      await lines(page, sums);
      await page.goto("changes/");
      await page.waitForLoadState("networkidle");
      await consult(page);
      await page.waitForLoadState("networkidle");
      await page.close();
      // Which of the five pieces plays first is chance and says nothing.
      return [...urls].filter((url) => !/\/[1-5]-[\w-]+\.m4a$/.test(url)).sort();
    }));
    expect(asked[0]).toEqual(asked[1]);
  });
  test("another language brings the words and the texts together", async ({ page }) => {
    await lines(page, "777777");
    await page.goto("changes/");
    await consult(page);
    const told = await page.locator(".tale").first().textContent();
    await page.locator("#lang").selectOption("uk");
    await expect(page.locator("html")).toHaveAttribute("lang", "uk");
    await expect(page.locator(".reading .name.first")).toHaveText("1. Небо");
    await expect(page.locator(".tale").first()).not.toHaveText(told!);
  });
  test("a language chosen while the book of another one is coming still opens the answer", async ({ page }) => {
    await lines(page, "777777");
    const come: Record<string, () => void> = {};
    for (const id of ["en", "uk"]) await page.route(new RegExp(`/${id}-[\\w-]+\\.js$`), async (route) => {
      await new Promise<void>((resolve) => (come[id] = resolve));
      await route.continue();
    });
    await page.goto("changes/");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Enter");
      await expect(page.locator("#source .line:not(.pending)")).toHaveCount(i + 1);
    }
    await page.keyboard.press("Enter");
    await page.locator("#lang").selectOption("uk");
    await expect.poll(() => Object.keys(come).length).toBe(2);
    const english = page.waitForResponse(/\/en-[\w-]+\.js$/);
    come.en!();
    await (await english).finished();
    await expect(page.locator(".captions .name.first")).toHaveText("1. Небо");
    come.uk!();
    await expect(answer(page)).toBeFocused();
    await expect(answer(page)).toHaveText(/[а-яіїєґ]{3}/i);
  });
  test("midnight between two throws takes nothing away, and the first tab to finish gives the answer of the new day", async ({ page, context }) => {
    const other = await context.newPage();
    await lines(page, "777777");
    await lines(other, "888888");
    const toss = async (tab: Page, from: number, to: number) => {
      for (let i = from; i < to; i++) {
        await tab.keyboard.press("Enter");
        await expect(tab.locator("#source .line:not(.pending)")).toHaveCount(i + 1);
      }
    };
    await other.goto("changes/");
    await toss(other, 0, 2);
    await page.goto("changes/");
    await toss(page, 0, 5);
    // The clock is that of the whole browser. A phone that wakes up looks at the date.
    await page.clock.setFixedTime(new Date("2027-01-01T00:01:00"));
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await expect(page.locator("#source .line:not(.pending)")).toHaveCount(5);
    await toss(page, 5, 6);
    await expect(other.locator(".reading .name.first")).toHaveText("1. Heaven");
    await expect(other.locator(".date")).toHaveText("01/01/2027");
  });
  test("a book that does not come leaves the drawing and says so", async ({ page }) => {
    await lines(page, "777777");
    await page.route(/\/en-[\w-]+\.js$/, (route) => route.abort());
    await page.goto("changes/");
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Enter");
      await expect(page.locator("#source .line:not(.pending)")).toHaveCount(i + 1);
    }
    await page.keyboard.press("Enter");
    await expect(page.locator(".captions .difference")).toHaveText(/did not load.*is saved/);
    await expect(page.locator("#spoken")).toHaveText(/did not load/);
    await page.unroute(/\/en-[\w-]+\.js$/);
    await page.reload();
    await expect(answer(page)).toHaveText(/\S{3}/);
  });
});

test.describe("a small phone held sideways", () => {
  test.use({ viewport: { width: 480, height: 320 } });
  test("the ways to the other pages stand on the page", async ({ page }) => {
    for (const part of ["changes/", "biorhythms/", ""]) {
      await page.goto(`./${part}`);
      const links = page.locator(".others a:visible");
      await expect(links).toHaveCount(2);
      for (const { left, right } of await links.evaluateAll((all) => all.map((link) => link.getBoundingClientRect().toJSON() as DOMRect))) {
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(480);
      }
    }
  });
});
