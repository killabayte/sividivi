import { expect, test, type Page } from "@playwright/test";

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const nameOf = (address: string) => address.match(/assets\/([a-z]+(-reversed)?)-[^/]*\.avif$/)?.[1];
/** Every stone and carving the page asks for, in this order and as often as it does. */
function listen(page: Page) {
  const asked: string[] = [];
  page.on("request", (request) => {
    const name = nameOf(request.url());
    if (name && !["pouch", "oats", "mandarin"].includes(name)) asked.push(name);
  });
  return asked;
}
const remember = (page: Page, key: string, value: unknown) =>
  page.addInitScript(([key, value]) => localStorage.setItem(`sividivi:1:${key}`, value!), [key, JSON.stringify(value)]);
const today = new Date(2026, 11, 31, 12);
const mine = (rune: string, piece?: string, reversed?: boolean) => ({ day: "2026-12-31", rune, piece, reversed });
const company = (people: object[], done = false) => ({ year: 2027, people, done });

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

test("a reading or a table that is already there asks for the stones in the same order as an empty one", async ({ browser, baseURL }) => {
  const traces = await Promise.all(
    [
      ["runes.day", null], ["runes.day", mine("raido", "oak")], ["runes.day", mine("raido", "oak", true)], ["runes.day", mine("blank", "yew")],
      ["runes.year", company([{ name: "Ann", rune: "othala", piece: "antler" }])], ["runes.year", company([{ name: "Ann", rune: "blank", piece: "dove" }], true)],
    ].map(async ([key, value]) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
      const page = await context.newPage();
      const asked = listen(page);
      await page.clock.setFixedTime(today);
      await remember(page, key as string, value);
      await page.goto(key === "runes.year" ? "./#/year" : "./");
      await expect(page.locator(".stone > :first-child, .print > img").first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      await context.close();
      return asked;
    }),
  );
  expect(traces[0]).toHaveLength(65);
  for (const trace of traces) expect(trace).toEqual(traces[0]);
});

test("carvings that did not come are asked for together, whichever of them is on the page", async ({ browser, baseURL }) => {
  // Both sides of two runes are missed at first.
  const traces = await Promise.all(
    ([["fehu", false], ["raido", true], ["algiz", false]] as const).map(async ([rune, reversed]) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
      const page = await context.newPage();
      const asked = listen(page), failed = new Set<string>();
      await page.route(/\/(fehu|raido)-[^/]*\.avif$/, (route) => {
        const name = nameOf(route.request().url())!;
        if (failed.has(name)) return route.continue();
        failed.add(name);
        return route.abort();
      });
      await page.clock.setFixedTime(today);
      await remember(page, "runes.day", mine(rune, "slate", reversed));
      await page.goto("./");
      await expect.poll(() => asked.length).toBe(69);
      // The one that was missed takes its place in the reading, and nothing else is asked for.
      await expect(page.locator(".specimen b")).toHaveCount(0);
      await expect(page.locator(".specimen canvas")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await context.close();
      return asked;
    }),
  );
  expect(traces[0]!.slice(65).sort()).toEqual(["fehu", "fehu-reversed", "raido", "raido-reversed"]);
  for (const trace of traces) expect(trace).toEqual(traces[0]);
});

test("a stone that does not come leaves its number, a carving its letter, and nobody waits for ever", async ({ page }) => {
  await page.clock.install({ time: today });
  // With nothing but zeros the shuffle moves every rune one place back: stone 2 holds the third rune, Thurisaz.
  await page.addInitScript(() => (crypto.getRandomValues = (values) => values));
  // These two never answer.
  await page.route(/\/(oak|raido)-[^/]*\.avif$/, () => {});
  await remember(page, "runes.year", company([{ name: "Ann", rune: "raido", piece: "slate" }, { name: "Bo", rune: "isa", piece: "yew" }]));
  await page.goto("./");
  await page.locator(".primary").click();
  await page.clock.runFor(7000);
  await expect(page.locator(".cast:enabled")).toHaveCount(25);
  await expect(page.locator(".cast b")).toHaveText(["2"]);
  await page.getByRole("button", { name: "Rune 2", exact: true }).click();
  await expect(heading(page)).toBeVisible();
  await expect(page.locator(".specimen b")).toHaveText("ᚦ");

  await page.goto("./#/year");
  await expect(heading(page)).toHaveText("Bo");
  await page.getByRole("button", { name: "Finish" }).click();
  // The names of the runes are there while the picture waits, and also when it has given up.
  await expect(page.locator(".print figcaption")).toHaveText(["AnnRaido", "BoIsa"]);
  await page.clock.runFor(16_000);
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.locator(".claimed figcaption")).toHaveText(["AnnRaido", "BoIsa"]);
  await expect(page.locator(".claimed b")).toHaveText(["ᚱ"]);
});

test("a picture that hangs does not keep the others from being asked for again", async ({ page }) => {
  await page.clock.install({ time: today });
  const asked = listen(page);
  let missed = false;
  await page.route(/\/oak-[^/]*\.avif$/, () => {});
  await page.route(/\/raido-(?!reversed)[^/]*\.avif$/, (route) => {
    if (missed) return route.continue();
    missed = true;
    return route.abort();
  });
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode, ready = { count: 0 };
    Object.assign(window, { ready });
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      ready.count += Number(this.src.startsWith("blob:"));
    };
  });
  await remember(page, "runes.day", mine("raido", "slate"));
  await page.goto("./");
  // Time stands still until the other 63 are here.
  await expect.poll(() => page.evaluate(() => (window as unknown as { ready: { count: number } }).ready.count)).toBe(63);
  await expect(page.locator(".specimen b")).toHaveText("ᚱ");
  await page.clock.runFor(33_000);
  await expect(page.locator(".specimen canvas")).toBeVisible();
  await expect(page.locator(".specimen b")).toHaveCount(0);
  expect(asked.slice(65)).toEqual(["raido", "oak"]);
});

test("a table from before the stones keeps its company, and a damaged one is cleared", async ({ browser, baseURL }) => {
  const seen = async (table: object) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.clock.setFixedTime(today);
    await remember(page, "runes.year", table);
    await page.goto("./#/year");
    await expect(heading(page)).toBeVisible();
    const text = await heading(page).innerText();
    let people: { name: string; rune: string; piece: string }[] = [];
    if (text !== "New Year’s table") {
      // The next guest writes the table down as it is now.
      await page.getByRole("button", { name: "Next person" }).click();
      await page.getByLabel("Your name").fill("Zoe");
      await page.getByLabel("Your name").press("Enter");
      await page.locator(".cast:enabled").first().click();
      await expect(heading(page)).toHaveText("Zoe");
      people = await page.evaluate(() => JSON.parse(localStorage.getItem("sividivi:1:runes.year")!).people);
    }
    await context.close();
    return people;
  };
  const ann = { name: "Ann", rune: "raido" }, bo = { name: "Bo", rune: "isa" }, cy = { name: "Cy", rune: "fehu" };
  const up = { reversed: false }, down = { reversed: true };
  // The fifth find is the usual one of Raido, and Cy has it already.
  const mixed = [ann, { ...bo, ...down, piece: "slate" }, { ...cy, ...down, piece: "basalt" }];
  const [open, done, both, ...damaged] = await Promise.all([
    seen(company([ann, bo])), seen(company([ann, bo], true)), seen(company(mixed)),
    ...[[{ ...ann, rune: ["raido"] }], [{ ...ann, rune: "toString" }], [ann, { ...bo, rune: "raido" }], [{ ...ann, name: " " }], [{ ...ann, name: "A".repeat(17) }]].map((people) => seen(company(people))),
  ]);
  for (const people of [open!, done!]) expect(people.slice(0, 2)).toEqual([{ ...ann, ...up, piece: "basalt" }, { ...bo, ...up, piece: "quartz" }]);
  // Isa looks the same upside down, so it is never reversed.
  expect(both!.slice(0, 3)).toEqual([{ ...ann, ...up, piece: "chalk" }, { ...bo, ...up, piece: "slate" }, { ...cy, ...down, piece: "basalt" }]);
  for (const people of [open!, done!, both!]) expect(new Set(people.map(({ piece }) => piece)).size).toBe(people.length);
  for (const people of damaged) expect(people).toEqual([]);
});

test("a touch at the edge of a stone takes this stone and not the one beside it", async ({ browser, baseURL }) => {
  // On the phone the squares around the sixth and the eleventh find reach over the edges of the first and the tenth.
  const taken = await Promise.all(([[87, 88], [113, 198]] as const).map(async ([x, y]) => {
    const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(2026, 10, 15, 12));
    await page.goto("./");
    await page.locator(".primary").click();
    await expect(page.locator(".cast:enabled")).toHaveCount(25);
    const cloth = (await page.locator(".casting").boundingBox())!;
    await page.mouse.click(cloth.x + (cloth.width * x) / 366, cloth.y + (cloth.height * y) / 434);
    await expect(page.getByText("Rune of the day")).toBeVisible();
    const { piece } = await page.evaluate(() => JSON.parse(localStorage.getItem("sividivi:1:runes.day")!));
    await context.close();
    return piece;
  }));
  expect(taken).toEqual(["chalk", "rust"]);
});
