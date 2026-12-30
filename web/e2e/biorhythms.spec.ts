import { expect, test, type Page } from "@playwright/test";

// 25 September 1991 is 12 878 days before 28 December 2026.
const day = new Date("2026-12-28T12:00:00"), born = "1991-09-25";
const slider = (page: Page) => page.getByRole("slider");
const shown = (page: Page) => page.locator("#date");
/** Somebody who has already seen the machine draw today. */
const returns = (page: Page) => page.addInitScript(([born]) => {
  localStorage.setItem("sividivi:1:birth", JSON.stringify(born));
  localStorage.setItem("sividivi:1:plotted", '"2026-12-28"');
}, [born]);

test.beforeEach(({ page }) => page.clock.setFixedTime(day));

for (const [locale, title, field, button, charge] of [
  ["en-US", "Biorhythms", "Date of birth", "Draw my biorhythms", "51%, rising"],
  ["uk-UA", "Біоритми", "Дата народження", "Намалювати біоритми", "51 %, зростає"],
  ["ru-RU", "Биоритмы", "Дата рождения", "Нарисовать биоритмы", "51 %, растёт"],
] as const) {
  test.describe(locale, () => {
    test.use({ locale });
    test("a birth date gives a day, stays on this device and is forgotten on request", async ({ page, baseURL }) => {
      const problems: string[] = [];
      page.on("pageerror", (error) => problems.push(String(error)));
      page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
      page.on("response", (response) => response.status() >= 400 && problems.push(`${response.status()}: ${response.url()}`));
      page.on("request", (request) => /^(data|blob):/.test(request.url()) || request.url().startsWith(baseURL!) || problems.push(request.url()));
      const fits = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

      await page.goto("biorhythms/");
      await expect(page).toHaveTitle(`SiviDivi · ${title}`);
      expect(await fits()).toBe(true);
      await page.getByLabel(field).fill(born);
      await page.getByRole("button", { name: button }).click();
      // A touch ends the opening.
      await page.keyboard.press("Shift");
      await expect(page.locator("#first")).toHaveText(charge);
      await expect(page.locator(".box b span")).toHaveText(["24", "28", "100"]);
      for (const words of ["#title", "#advice", "#deed"]) await expect(page.locator(words)).toHaveText(/\S{3}/);
      expect(await fits()).toBe(true);

      await page.reload();
      await expect(page.locator("#first")).toHaveText(charge);
      await page.locator("#forget").click();
      await expect(page.getByLabel(field)).toHaveValue("");
      expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain("1991");
      expect(problems).toEqual([]);
    });
  });
}

test("a date that has not come yet and half a date are refused in plain words", async ({ page }) => {
  await page.goto("biorhythms/");
  const draw = page.getByRole("button", { name: "Draw my biorhythms" });
  await draw.click();
  await expect(page.getByRole("alert")).toHaveText("Please enter your full date of birth.");
  await page.getByLabel("Date of birth").fill("2026-12-29");
  await draw.click();
  await expect(page.getByRole("alert")).toHaveText("That date hasn’t come yet.");
  await expect(slider(page)).toHaveCount(0);
  // Somebody born today has a rhythm too.
  await page.getByLabel("Date of birth").fill("2026-12-28");
  await draw.click();
  await expect(page.locator(".box b span")).toHaveText(["50", "50", "50"]);
});

test("the paper goes with the finger, with the keys and with the arrows, and never before the birth", async ({ page }) => {
  await returns(page);
  await page.goto("biorhythms/");
  await expect(shown(page)).toHaveText("Today · 28 December 2026");
  await slider(page).press("ArrowRight");
  await expect(shown(page)).toHaveText("29 December 2026");
  await page.getByRole("button", { name: "Previous day" }).click();
  await expect(shown(page)).toHaveText("Today · 28 December 2026");

  const { x, y, width, height } = (await page.locator("#chart").boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 - width / 4, y + height / 2, { steps: 5 });
  await page.mouse.up();
  // The phone shows 32 days.
  await expect(shown(page)).toHaveText("5 January 2027");
  await page.getByRole("button", { name: "Back to today" }).click();
  await expect(shown(page)).toHaveText("Today · 28 December 2026");

  await slider(page).press("Home");
  await expect(shown(page)).toHaveText("25 September 1991");
  await expect(page.getByRole("button", { name: "Previous day" })).toBeDisabled();
});

test("a date forgotten in one tab is gone from the others", async ({ page, context }) => {
  await page.goto("biorhythms/");
  await page.getByLabel("Date of birth").fill(born);
  await page.getByRole("button", { name: "Draw my biorhythms" }).click();
  const other = await context.newPage();
  await other.clock.setFixedTime(day);
  await other.goto("biorhythms/");
  await slider(other).press("Home");
  await expect(shown(other)).toHaveText("25 September 1991");
  // The other tab is empty at once, also when its new page is slow to come.
  let answer = () => {};
  const held = new Promise<void>((done) => (answer = done)), left: string[] = [];
  await other.route("**/biorhythms/", async (route) => {
    await held;
    await route.continue();
  });
  await other.evaluate(() => void setInterval(() => console.log(document.body.innerHTML), 50));
  const asked = other.waitForRequest("**/biorhythms/");
  await page.bringToFront();
  await page.locator("#forget").click();
  await asked;
  other.on("console", (message) => left.push(message.text()));
  await expect.poll(() => left.at(-1)).toBe("");
  answer();
  for (const tab of [page, other]) {
    await expect(tab.getByLabel("Date of birth")).toHaveValue("");
    expect(await tab.locator("body").innerHTML()).not.toContain("1991");
  }
});

test("the second sheet fits after every change of the window: its scale, and the companion in the corner or on the curve", async ({ page }) => {
  await returns(page);
  await page.setViewportSize({ width: 899, height: 900 });
  await page.goto("biorhythms/");
  await expect(page.locator("#first")).toHaveText("51%, rising");
  /** By how many pixels something stands in a wrong place. */
  const wrong = () => page.evaluate(() => {
    const $ = (name: string) => document.querySelector<HTMLElement>(name)!, wide = innerWidth >= 900;
    // The paper lies a little askew, so everything is measured on the paper itself.
    const road = $("#road"), walker = $("#walker"), sheet = walker.offsetParent!, moved = new DOMMatrix(getComputedStyle(walker).transform);
    const foot = walker.offsetTop + walker.offsetHeight + moved.f, middle = walker.offsetLeft + walker.offsetWidth / 2 + moved.e - sheet.clientWidth / 2;
    const lines = [...document.querySelectorAll("#ruler path")].map((line) => Number(line.getAttribute("d")!.match(/ (.+)h/)![1])), zero = lines[0]!, hundred = lines.at(-1)!;
    // Under 0 there is a margin of 11, over 100 there is room for the caption or for the companion.
    const scale = [zero - (road.clientHeight - 11), hundred - (wide ? 32 : walker.clientHeight * 0.94)];
    const companion = wide
      ? [Math.max(0, walker.offsetHeight - foot), sheet.clientHeight - foot - 6, sheet.clientWidth / 2 - middle - walker.offsetWidth * 0.66]
      : [middle, foot - (zero + ((hundred - zero) * 51) / 100)];
    return Math.max(...[...scale, ...companion].map(Math.abs));
  });
  // Both sides of the border between the two layouts, a tall narrow monitor, and a height that changes the second sheet only.
  for (const [width, height] of [[899, 900], [900, 900], [899, 900], [1024, 1600], [1440, 1660], [1440, 1520], [1440, 1660], [390, 844]] as const) {
    await page.setViewportSize({ width, height });
    await expect.poll(wrong, `${width} x ${height}`).toBeLessThan(2);
  }
});

test("a forgotten day is not heard either, not even in a tab that nobody has touched", async ({ page, context }) => {
  await page.goto("biorhythms/");
  await page.getByLabel("Date of birth").fill(born);
  await page.getByRole("button", { name: "Draw my biorhythms" }).click();
  const other = await context.newPage(), problems: string[] = [], reports: string[] = [];
  other.on("pageerror", (error) => problems.push(String(error)));
  await other.clock.install({ time: day });
  await other.addInitScript(() => {
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        console.log("sound");
      }
    };
  });
  await other.goto("biorhythms/");
  // The day is read, and its music is chosen.
  await other.clock.runFor(1000);
  let answer = () => {};
  const held = new Promise<void>((done) => (answer = done));
  await other.route("**/biorhythms/", async (route) => {
    await held;
    await route.continue();
  });
  other.on("console", (message) => reports.push(message.text()));
  const asked = other.waitForRequest("**/biorhythms/");
  await page.bringToFront();
  await page.locator("#forget").click();
  await asked;
  await other.bringToFront();
  await other.mouse.click(200, 400);
  await page.waitForTimeout(500);
  expect(reports).toEqual([]);
  expect(problems).toEqual([]);
  answer();
  await expect(other.getByLabel("Date of birth")).toBeVisible();
  await expect(other.getByLabel("Date of birth")).toHaveValue("");
  expect(await other.evaluate(() => localStorage.getItem("sividivi:1:birth"))).toBeNull();
});

test("the music follows the day, and the host can't tell which piece is heard", async ({ page }) => {
  const names: string[] = [];
  page.on("request", (request) => /\.m4a$/.test(request.url()) && names.push(request.url().match(/(\w+)-[^/]+$/)![1]!));
  await page.addInitScript(() => {
    const heard: number[] = [], { start } = AudioBufferSourceNode.prototype;
    Object.assign(window, { heard });
    AudioBufferSourceNode.prototype.start = function (when, offset) {
      heard.push(Math.round(this.loopEnd));
      start.call(this, when, offset);
    };
  });
  await returns(page);
  await page.goto("biorhythms/");
  await page.waitForLoadState("networkidle");
  expect(names).toEqual([]);
  const heard = () => page.evaluate(() => (window as unknown as { heard: number[] }).heard);
  await page.locator("#title").click();
  await expect.poll(heard).toHaveLength(1);
  expect(names.sort()).toEqual(["dancing", "full", "slow", "sunny"]);
  // Four days earlier the charge was 29.
  for (let i = 0; i < 4; i++) await slider(page).press("ArrowLeft");
  await expect.poll(heard).toHaveLength(2);
  expect(await heard()).toEqual([74, 49]);
  await page.getByRole("button", { name: "Music" }).click();
  await page.getByRole("radio", { name: "No music" }).check();
  await page.reload();
  await page.locator("#title").click();
  await page.waitForTimeout(300);
  expect(await heard()).toEqual([]);
});

test("the companion is chosen once, and the language goes with the reader to the runes and back", async ({ page }) => {
  await returns(page);
  await page.goto("biorhythms/");
  await page.getByRole("button", { name: "Change companion" }).click();
  await page.getByRole("radio", { name: "Robot" }).check({ force: true });
  await expect(page.locator("#pose .on")).toHaveAttribute("src", /robot-3/);
  await page.keyboard.press("Escape");
  await page.getByRole("combobox", { name: "Language" }).selectOption("Українська");
  await page.getByRole("link", { name: "Руни" }).click();
  await expect(page).toHaveTitle("SiviDivi · Віщування");
  await page.getByRole("link", { name: "Біоритми" }).click();
  await expect(page).toHaveTitle("SiviDivi · Біоритми");
  await expect(page.locator("#pose .on")).toHaveAttribute("src", /robot-3/);
});

test("the companions to choose from look the same on every day", async ({ page }) => {
  await returns(page);
  await page.goto("biorhythms/");
  // The worst day of the month.
  for (let i = 0; i < 6; i++) await slider(page).press("ArrowLeft");
  await expect(page.locator("#walker")).toHaveAttribute("data-mood", "1");
  await page.waitForLoadState("networkidle");
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url().match(/([a-z]+-\d)-[^/]+$/)?.[1] ?? request.url()));
  await page.getByRole("button", { name: "Change companion" }).click();
  await page.waitForLoadState("networkidle");
  expect(asked.sort()).toEqual(["human-3", "robot-3"]);
});

test("of the runes and the biorhythms only the page touched last is heard, and what was silenced meanwhile stays silent", async ({ page, context }) => {
  await context.addInitScript(() => {
    const outputs: AudioContext[] = [], playing = new Set<AudioBufferSourceNode>(), { start, stop } = AudioBufferSourceNode.prototype;
    window.AudioContext = class extends AudioContext {
      constructor() {
        super();
        outputs.push(this);
      }
    };
    AudioBufferSourceNode.prototype.start = function (when, offset) {
      if (this.loop) playing.add(this);
      start.call(this, when, offset);
    };
    AudioScheduledSourceNode.prototype.stop = function (when) {
      playing.delete(this as AudioBufferSourceNode);
      stop.call(this, when);
    };
    Object.assign(window, { sounds: () => (outputs.some(({ state }) => state === "running") ? playing.size : 0) });
  });
  const sounds = (tab: Page) => expect.poll(() => tab.evaluate(() => (window as unknown as { sounds: () => number }).sounds()));
  await page.goto("./");
  await page.getByRole("heading", { level: 1 }).click();
  // The tune and its fire.
  await sounds(page).toBe(2);
  const rhythms = await context.newPage();
  // The one touched later is known by its clock.
  await rhythms.clock.setFixedTime(new Date(+day + 1000));
  await returns(rhythms);
  await rhythms.goto("biorhythms/");
  // A key on the paper is enough, there is no click.
  await slider(rhythms).press("ArrowRight");
  await sounds(rhythms).toBe(1);
  await sounds(page).toBe(0);
  await page.getByRole("button", { name: "Music" }).click();
  await page.getByRole("radio", { name: "No music" }).check();
  await sounds(rhythms).toBe(0);
  await slider(rhythms).press("ArrowRight");
  await rhythms.waitForTimeout(500);
  await sounds(rhythms).toBe(0);
});
