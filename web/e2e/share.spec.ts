import { readdirSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import en from "../src/runes/en.json" with { type: "json" };

const button = (page: Page, name: string) => page.getByRole("button", { name });
const heading = (page: Page) => page.getByRole("heading", { level: 1 });
/** The two buttons that every language has: cast or share first, the friend second. */
const first = (page: Page) => page.locator(".primary");
const second = (page: Page) => page.locator(".secondary");
/** With nothing but zeros the shuffle moves every rune one place back: stone 8 holds the ninth rune, Hagalaz. */
const known = (page: Page) => page.addInitScript(() => (crypto.getRandomValues = (values) => values));

type Answer = "taken" | "closed" | "refused";
/** `texts` is everything written on a picture since the last one that was shared. */
type Shared = { name: string; type: string; keys: string[]; address: string; texts: string[] };
/** A share menu that writes down what it gets and answers as told, one answer after the other. */
const menu = (page: Page, ...answers: Answer[]) =>
  page.addInitScript((answers) => {
    const shared: Shared[] = [], texts: string[] = [], write = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...what) {
      texts.push(what[0]);
      write.apply(this, what);
    };
    Object.assign(window, { shared });
    navigator.canShare = () => true;
    navigator.share = async (what) => {
      const [file] = what!.files!;
      shared.push({ name: file!.name, type: file!.type, keys: Object.keys(what!), address: URL.createObjectURL(file!), texts: texts.splice(0) });
      const answer = answers[shared.length - 1] ?? "taken";
      if (answer !== "taken") throw new DOMException("", answer === "closed" ? "AbortError" : "NotAllowedError");
    };
  }, answers);
const shared = (page: Page) => page.evaluate(() => (window as unknown as { shared: Shared[] }).shared);
const sizeOf = (page: Page, address: string) =>
  page.evaluate(async (src) => {
    const img = Object.assign(new Image(), { src });
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, address);

/** Says that the page has come to rest in the reading of this rune. */
const reads = async (page: Page, rune: string) => {
  await expect(heading(page)).toHaveText(rune);
  await expect(page.locator(".cast")).toHaveCount(0);
};

async function draw(page: Page, stone: number) {
  await page.locator(".cast").nth(stone - 1).click();
  await expect(page.locator(".reading")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // An ordinary day: from 31 December to 14 January the table looks different.
  await page.clock.setFixedTime(new Date(2026, 10, 15, 12));
});

test("a phone gets one JPEG of the right rune in its share menu, a friend's too", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await known(page);
  await menu(page);
  await page.goto("./");
  await first(page).click();
  await draw(page, 8);
  await button(page, "Share the picture").click();
  await expect.poll(() => shared(page)).toHaveLength(1);
  await button(page, "Let a friend draw").click();
  await draw(page, 1);
  await button(page, "Share the picture").click();
  await expect.poll(() => shared(page)).toHaveLength(2);
  const all = await shared(page);
  // The name of the file says no rune: it stays in the list of downloads.
  expect(all).toMatchObject(Array(2).fill({ name: "SiviDivi-2026-11-15.jpg", type: "image/jpeg", keys: ["files"] }));
  expect(all.map(({ texts }) => ["Hagalaz", "Uruz"].filter((rune) => texts.includes(rune)))).toEqual([["Hagalaz"], ["Uruz"]]);
  for (const { address } of all) expect(await sizeOf(page, address)).toEqual([1080, 1350]);
});

test("the picture of a reversed rune says so and carries its own sentence", async ({ page }) => {
  // With nothing but ones the first stone is Fehu, upside down.
  await page.addInitScript(() => (crypto.getRandomValues = (values) => (new Uint8Array(values!.buffer).forEach((_, i, all) => (all[i] = Number(i % 4 === 0))), values)));
  await menu(page);
  await page.goto("./");
  await first(page).click();
  await draw(page, 1);
  await button(page, "Share the picture").click();
  await expect.poll(() => shared(page)).toHaveLength(1);
  const written = (await shared(page))[0]!.texts.join(" ");
  expect(written).toContain("Rune of the day, reversed Fehu");
  expect(written).toContain(en.fehu.reversed.now);
  expect(written).not.toContain(en.fehu.now);
});

test("a closed menu is an answer, a refused one offers to save", async ({ page }) => {
  await known(page);
  await menu(page, "closed", "refused");
  const saved: string[] = [];
  page.on("download", (download) => saved.push(download.suggestedFilename()));
  await page.goto("./");
  await first(page).click();
  await draw(page, 8);
  await button(page, "Share the picture").click();
  await expect.poll(() => shared(page)).toHaveLength(1);
  await expect(page.getByRole("status")).toBeEmpty();
  await button(page, "Share the picture").click();
  await expect(page.getByRole("status")).toHaveText("Couldn’t share the picture. You can save it instead.");
  expect(saved).toEqual([]);
  await button(page, "Save the picture").click();
  await expect.poll(() => saved).toEqual(["SiviDivi-2026-11-15.jpg"]);
});

test("a browser without the menu saves the picture", async ({ page }) => {
  await known(page);
  await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: undefined }));
  await page.goto("./");
  await first(page).click();
  await draw(page, 8);
  const [saved] = await Promise.all([page.waitForEvent("download"), button(page, "Save the picture").click()]);
  expect(saved.suggestedFilename()).toBe("SiviDivi-2026-11-15.jpg");
  expect(await sizeOf(page, `data:image/jpeg;base64,${readFileSync(await saved.path()).toString("base64")}`)).toEqual([1080, 1350]);
});

test("a picture that did not come out can be tried again, and one in the old language cannot be shared", async ({ page }) => {
  await page.addInitScript(() => {
    const make = HTMLCanvasElement.prototype.toBlob;
    const waiting: (() => void)[] = [];
    let times = 0;
    Object.assign(window, { waiting });
    HTMLCanvasElement.prototype.toBlob = function (...how) {
      times += 1;
      if (times === 1) how[0](null);
      else if (times === 2) make.apply(this, how);
      else waiting.push(() => make.apply(this, how));
    };
  });
  await menu(page);
  await page.goto("./");
  await first(page).click();
  await draw(page, 8);
  await expect(page.getByRole("status")).toHaveText("Couldn’t make the picture.");
  await button(page, "Try again").click();
  await expect(button(page, "Share the picture")).toBeEnabled();
  await expect(page.getByRole("status")).toBeEmpty();
  // The first page in the new language already has a button that waits.
  const atOnce = await page.getByRole("combobox").evaluate((select: HTMLSelectElement) =>
    new Promise((done) => {
      const button = document.querySelector<HTMLButtonElement>(".share")!;
      new MutationObserver(() => done([button.textContent, button.disabled])).observe(button, { subtree: true, childList: true, characterData: true });
      select.value = "uk";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }));
  expect(atOnce).toEqual(["Поділитися картинкою", true]);
  await page.waitForFunction(() => (window as unknown as { waiting: unknown[] }).waiting.length === 1);
  await expect(first(page)).toBeDisabled();
  await page.evaluate(() => (window as unknown as { waiting: (() => void)[] }).waiting[0]!());
  await expect(first(page)).toBeEnabled();
});

test("the host cannot tell the rune, the friend's rune or the language from what the page asks for", async ({ browser, baseURL }) => {
  const files = readdirSync("dist/assets").map((name) => `${baseURL}assets/${name}`);
  const traces = await Promise.all(
    ([["en", 8, 1], ["uk", 3, 20], ["cis", 24, 13]] as const).map(async ([language, mine, friend]) => {
      const context = await browser.newContext({ baseURL, locale: "en-US", reducedMotion: "reduce" });
      const page = await context.newPage();
      // Each once: how often a file is asked for again depends on when the browser tidies its memory.
      const asked = new Set<string>();
      // Each step on its own: a person may leave after the first one.
      const steps: string[][] = [];
      const step = async () => {
        await page.waitForLoadState("networkidle");
        steps.push([...asked].sort());
      };
      page.on("request", (request) => {
        if (/^(data|blob):/.test(request.url())) return;
        expect([baseURL, ...files]).toContain(request.url());
        asked.add([request.method(), request.url(), request.postData(), JSON.stringify(request.headers())].join(" "));
      });
      await page.clock.setFixedTime(new Date(2026, 10, 15, 12));
      await known(page);
      await menu(page);
      await context.addInitScript((language) => localStorage.setItem("sividivi:1:language", JSON.stringify(language)), language);
      await page.goto("./");
      await step();
      await first(page).click();
      await draw(page, mine);
      await first(page).click();
      await expect.poll(() => shared(page)).toHaveLength(1);
      await step();
      await second(page).click();
      await draw(page, friend);
      await first(page).click();
      await expect.poll(() => shared(page)).toHaveLength(2);
      await page.locator('a[href="#/about"]').click();
      await expect(page.locator(".about")).toBeVisible();
      await page.getByRole("combobox").selectOption("uk");
      await step();
      await context.close();
      return steps;
    }),
  );
  expect(traces[0]!.at(-1)!.length).toBeGreaterThan(10);
  expect(traces[1]).toEqual(traces[0]);
  expect(traces[2]).toEqual(traces[0]);
});

test("About opens from everywhere, and a friend finds the rune again", async ({ page }) => {
  await known(page);
  await menu(page);
  await page.goto("./");
  await page.getByRole("link", { name: "About" }).click();
  await expect(heading(page)).toBeFocused();
  await expect(page).toHaveTitle("About SiviDivi");
  await page.getByRole("combobox").selectOption("СНГ");
  await expect(page).toHaveTitle("О SiviDivi");
  await page.getByRole("combobox").selectOption("English");
  await page.getByRole("link", { name: "Back to the table" }).click();
  await first(page).click();
  await draw(page, 8);
  await button(page, "Let a friend draw").click();
  await draw(page, 1);
  await expect(heading(page)).toHaveAccessibleDescription("Your friend’s rune");

  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const back of [() => page.goBack(), () => page.getByRole("link", { name: "Back to the table" }).click()]) {
    await page.getByRole("link", { name: "About" }).click();
    await expect(heading(page)).toHaveText("About SiviDivi");
    await back();
    await expect(heading(page)).toHaveText("Uruz");
    await expect(page.locator(".fresh")).toHaveCount(0);
  }
  await button(page, "Share the picture").click();
  await expect.poll(async () => (await shared(page)).map(({ texts }) => texts.includes("Uruz"))).toEqual([true]);
  await button(page, "Back to my rune").click();
  await expect(heading(page)).toHaveText("Hagalaz");
});

test("a stone that was turning when About came has turned, for the owner and for a friend", async ({ page }) => {
  await known(page);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // About is the page before the table, so the way back leads there from an open cloth.
  await page.goto("./#/about");
  await page.getByRole("link", { name: "Back to the table" }).click();
  const interrupted = async (stone: number) => {
    await page.locator(".cast:enabled").nth(stone - 1).click();
    await page.locator(".picked .flip").evaluate((flip) => flip.getAnimations()[0]!.pause());
    await page.goBack();
    await expect(heading(page)).toHaveText("About SiviDivi");
    await page.goForward();
  };
  await first(page).click();
  // An untouched cloth waits for its choice.
  await page.goBack();
  await page.goForward();
  await expect(page.locator(".cast")).toHaveCount(25);
  await interrupted(8);
  await reads(page, "Hagalaz");
  await second(page).click();
  await interrupted(1);
  await reads(page, "Uruz");
  await button(page, "Back to my rune").click();
  await reads(page, "Hagalaz");
});
