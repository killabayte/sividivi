import { expect, test, type Page } from "@playwright/test";
import en from "../src/runes/en.json" with { type: "json" };

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
type Kept = { year: number; people: { name: string; rune: string }[] } | null;
const kept = (page: Page): Promise<Kept> => page.evaluate(() => JSON.parse(localStorage.getItem("sividivi:1:runes.year") ?? "null"));

async function turn(page: Page, name: string, stone = 3) {
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Your name").press("Enter");
  await expect(heading(page)).toHaveText(`${name} Choose a rune`);
  await page.getByRole("button", { name: `Rune ${stone}`, exact: true }).click();
  await expect(page.getByText("Rune for 2027")).toBeVisible();
  await expect(heading(page)).toHaveText(name);
}

test("four people draw with one phone over midnight, and the names leave it only in the picture", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => /^(data|blob):/.test(request.url()) || asked.push(request.url() + (request.postData() ?? "")));
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (what) => void Object.assign(window, { shared: what!.files });
    const made = new Map<string, Blob>(), create = URL.createObjectURL;
    URL.createObjectURL = (file: Blob) => {
      const place = create(file);
      made.set(place, file);
      return place;
    };
    Object.assign(window, { made });
  });
  await page.clock.install({ time: new Date(2026, 11, 31, 23, 50) });
  await page.goto("./");
  await page.getByRole("link", { name: "New Year’s table" }).click();
  await turn(page, "Olena");
  await expect(page.locator("details p").first()).toBeHidden();
  await page.getByText("Name and use").click();
  await expect(page.locator("details p")).toHaveCount(2);
  for (const text of await page.locator("details p").all()) await expect(text).toBeVisible();
  await button(page, "Next person").click();
  await turn(page, "Marko");
  await page.clock.fastForward("00:20:00");
  await expect(heading(page)).toHaveText("Marko");
  // A phone that has been away loads the page again.
  await page.reload();
  await expect(heading(page)).toHaveText("Marko");
  await button(page, "Next person").click();
  await turn(page, "Sofia");
  await button(page, "Next person").click();
  await page.getByLabel("Your name").fill("Adam");
  await button(page, "Choose a rune").click();
  await expect(page.locator(".cast")).toHaveCount(22);
  await expect(page.locator(".claimed figcaption")).toHaveText(["Olena", "Marko", "Sofia"]);
  await button(page, "Rune 22").click();
  await button(page, "Finish").click();
  await expect(page.locator(".print > img")).toHaveAttribute("alt", /^Olena: [\w, ]+; Marko: [\w, ]+; Sofia: [\w, ]+; Adam: [\w, ]+$/);
  await button(page, "Share the picture").click();
  // What is shared is the very file that the page shows.
  expect(await page.evaluate(() => {
    const { shared, made } = window as unknown as { shared: File[]; made: Map<string, File> };
    return shared.map((file) => [file.name, file.type, file === made.get(document.querySelector<HTMLImageElement>(".print > img")!.src)]);
  })).toEqual([["SiviDivi-2027.jpg", "image/jpeg", true]]);

  const table = await kept(page);
  expect(table!.people.map(({ name }) => name)).toEqual(["Olena", "Marko", "Sofia", "Adam"]);
  expect(new Set(table!.people.map(({ rune }) => rune)).size).toBe(4);
  // All 26 stones, all 39 carvings and the three things beside them are asked for, and nothing else speaks of a rune or a name.
  const art = asked.filter((request) => request.endsWith(".avif"));
  expect(new Set(art).size).toBe(68);
  for (const { name, rune } of table!.people)
    expect(asked.filter((request) => request.includes(name) || (request.includes(rune) && !art.includes(request)))).toEqual([]);

  // The table is still there after a reload, and two touches in one place do not clear it.
  await page.reload();
  await expect(page.locator(".print > img")).toBeVisible();
  await button(page, "Clear the table").click();
  await expect(button(page, "Cancel")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button(page, "Clear the table")).toBeFocused();
  expect((await kept(page))!.people).toHaveLength(4);
  await button(page, "Clear the table").click();
  await button(page, "Clear").click();
  await expect(page.getByLabel("Your name")).toBeVisible();
  expect((await kept(page))!.people).toHaveLength(0);
});

test("twelve people get twelve runes, then the table is full", async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.setFixedTime(new Date(2027, 0, 14, 12));
  await page.goto("./#/year");
  for (let i = 1; i <= 11; i++) {
    await turn(page, `Guest ${i}`, 13);
    await button(page, "Next person").click();
  }
  // In another tab somebody else is about to take the last place.
  const other = await context.newPage();
  await other.emulateMedia({ reducedMotion: "reduce" });
  await other.clock.setFixedTime(new Date(2027, 0, 14, 12));
  await other.goto("./#/year");
  await button(other, "Next person").click();
  await other.getByLabel("Your name").fill("Marko");
  await button(other, "Choose a rune").click();
  await page.bringToFront();
  await turn(page, "Guest 12", 13);
  await expect(button(page, "Next person")).toHaveCount(0);
  expect(new Set((await kept(page))!.people.map(({ rune }) => rune)).size).toBe(12);
  await button(page, "Finish").click();
  expect(await page.locator(".print > img").evaluate((img: HTMLImageElement) => img.decode().then(() => [img.naturalWidth, img.naturalHeight]))).toEqual([1080, 1350]);
  await expect(button(page, "Next person")).toHaveCount(0);
  // The one who came too late does not sit at the next table.
  await other.bringToFront();
  await button(other, "Clear the table").click();
  await button(other, "Clear").click();
  await expect(other.getByLabel("Your name")).toBeEmpty();
});

test("two tabs never give one rune twice, and after the holidays there is no table", async ({ page, context }) => {
  await page.clock.setFixedTime(new Date(2027, 0, 1, 12));
  // With nothing but zeros every shuffle is the same, so stone 5 hides the same rune in both tabs.
  await context.addInitScript(() => (crypto.getRandomValues = (values) => values));
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date(2027, 0, 1, 12));
  for (const [tab, name] of [[page, "Olena"], [other, "Marko"]] as const) {
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.goto("./#/year");
    await tab.getByLabel("Your name").fill(name);
    await button(tab, "Choose a rune").click();
  }
  await page.bringToFront();
  await page.getByRole("button", { name: "Rune 5", exact: true }).click();
  await expect(heading(page)).toHaveText("Olena");
  // Marko keeps the turn, with the stones that are left.
  await other.bringToFront();
  await expect(other.locator(".claimed figcaption")).toHaveText(["Olena"]);
  await expect(other.locator(".cast")).toHaveCount(24);
  await other.getByRole("button", { name: "Rune 5", exact: true }).click();
  await expect(heading(other)).toHaveText("Marko");
  const { people } = (await kept(other))!;
  expect(people.map(({ name }) => name)).toEqual(["Olena", "Marko"]);
  expect(people[0]!.rune).not.toBe(people[1]!.rune);
  // Olena's tab finishes with everybody at the table.
  await page.bringToFront();
  await button(page, "Finish").click();
  const picture = page.locator(".print > img");
  await expect(picture).toHaveAttribute("alt", /^Olena: [\w, ]+; Marko: [\w, ]+$/);
  const runes = await picture.getAttribute("alt");
  await page.reload();
  await expect(picture).toHaveAttribute("alt", runes!);
  expect((await kept(page))!.people).toEqual(people);

  await page.clock.setFixedTime(new Date(2027, 0, 15, 12));
  await page.reload();
  await expect(button(page, "Cast the runes")).toBeVisible();
  await expect(page.getByRole("link", { name: "New Year’s table" })).toHaveCount(0);
});

test("whoever turns a stone reads that rune, also when somebody draws in another tab meanwhile", async ({ page, context }) => {
  const other = await context.newPage();
  // With nothing but ones the first stone is Fehu, upside down. With zeros every rune moves one place back, and all are upright.
  await page.addInitScript(() => (crypto.getRandomValues = (values) => (new Uint8Array(values!.buffer).forEach((_, i, all) => (all[i] = Number(i % 4 === 0))), values)));
  await other.addInitScript(() => (crypto.getRandomValues = (values) => values));
  await other.emulateMedia({ reducedMotion: "reduce" });
  for (const [tab, name] of [[page, "Ann"], [other, "Bo"]] as const) {
    await tab.clock.setFixedTime(new Date(2027, 0, 1, 12));
    await tab.goto("./#/year");
    await tab.getByLabel("Your name").fill(name);
    await button(tab, "Choose a rune").click();
    await expect(tab.locator(".cast:enabled")).toHaveCount(25);
  }
  await page.bringToFront();
  await page.getByRole("button", { name: "Rune 1", exact: true }).click();
  await page.evaluate(() => document.getAnimations().forEach((motion) => motion.pause()));
  await other.bringToFront();
  await other.getByRole("button", { name: "Rune 10", exact: true }).click();
  await expect(heading(other)).toHaveText("Bo");
  await expect(other.locator("#rune")).toHaveText("Isa");
  await page.bringToFront();
  await page.evaluate(() => document.getAnimations().forEach((motion) => motion.play()));
  await expect(heading(page)).toHaveText("Ann");
  await expect(heading(page)).toHaveAccessibleDescription("Rune for 2027, reversed Fehu");
  await expect(page.locator(".closing")).toHaveText(en.fehu.reversed.ahead);

  // Her reading ends with the table. The next company in the other tab is followed like any other, also when one of them
  // draws the rune that was hers.
  await other.bringToFront();
  await button(other, "Finish").click();
  await expect(page.locator(".print > img")).toHaveAttribute("alt", "Ann: Fehu, reversed; Bo: Isa");
  await button(other, "Clear the table").click();
  await button(other, "Clear").click();
  await turn(other, "Dan", 25);
  await expect(heading(page)).toHaveText("Dan");
  await expect(heading(page)).toHaveAccessibleDescription("Rune for 2027 Fehu");
  await button(other, "Next person").click();
  await turn(other, "Eve", 9);
  await expect(heading(page)).toHaveText("Eve");
});

test("the host learns nothing about a name, not even its alphabet", async ({ browser, baseURL }) => {
  const traces = await Promise.all(
    [["Ann", 1], ["Łukasz", 7], ["Әлия", 13], ["Ґалаґан", 24]].map(async ([name, stone]) => {
      const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
      const page = await context.newPage();
      const asked = new Set<string>();
      page.on("request", (request) => /^(data|blob):/.test(request.url()) || asked.add(`${request.method()} ${request.url()} ${request.postData()}`));
      await page.clock.setFixedTime(new Date(2026, 11, 31, 20));
      await page.goto("./#/year");
      await turn(page, name as string, stone as number);
      await button(page, "Finish").click();
      await expect(page.locator(".print > img")).toBeVisible();
      await page.waitForLoadState("networkidle");
      await context.close();
      return [...asked].sort();
    }),
  );
  for (const trace of traces) expect(trace).toEqual(traces[0]);
});

test("a browser that keeps nothing still seats a company", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new DOMException("", "SecurityError"); } }));
  await page.clock.setFixedTime(new Date(2026, 11, 31, 20));
  await page.goto("./#/year");
  for (const name of ["Olena", "Marko"]) {
    await turn(page, name);
    if (name === "Olena") await button(page, "Next person").click();
  }
  await button(page, "Finish").click();
  await expect(page.locator(".print > img")).toHaveAttribute("alt", /^Olena: [\w, ]+; Marko: [\w, ]+$/);
  // The rune of the day is another page. The company is still there after it.
  await page.getByRole("link", { name: "Rune of the day" }).click();
  await expect(button(page, "Rune of the day")).toBeVisible();
  await page.goBack();
  await expect(page.locator(".print > img")).toHaveAttribute("alt", /^Olena: [\w, ]+; Marko: [\w, ]+$/);
});

test("a table that is there before the page loads tells the host nothing either", async ({ browser, baseURL }) => {
  const traces = await Promise.all(
    ["Ann", "Łukasz", "Әлия", "Αλέξης"].map(async (name) => {
      const orders: string[][] = [];
      for (const done of [false, true]) {
        const context = await browser.newContext({ baseURL, reducedMotion: "reduce" });
        await context.addInitScript((table) => localStorage.setItem("sividivi:1:runes.year", table), JSON.stringify({ year: 2027, people: [{ name, rune: "raido", reversed: true, piece: "oak" }], done }));
        const page = await context.newPage();
        // The order counts here: the letters of a name must not come before those that everybody asks for.
        const fonts: string[] = [];
        page.on("request", (request) => request.url().endsWith(".woff2") && fonts.push(request.url()));
        await page.clock.setFixedTime(new Date(2026, 11, 31, 20));
        await page.goto("./#/year");
        await expect(done ? page.locator(".print > img") : heading(page)).toBeVisible();
        await page.waitForLoadState("networkidle");
        await context.close();
        orders.push(fonts);
      }
      return orders;
    }),
  );
  expect(traces[0]![0]!.length).toBeGreaterThan(6);
  for (const trace of traces) expect(trace).toEqual(traces[0]);
});
