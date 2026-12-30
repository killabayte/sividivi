import { expect, test, type Page } from "@playwright/test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const spread = (page: Page, name: string) => page.getByRole("radio", { name });
const names = (page: Page) => page.getByRole("heading", { level: 2 });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 10, 15, 12));
  // With nothing but zeros the shuffle moves every rune one place back, and all lie upright.
  await page.addInitScript(() => (crypto.getRandomValues = (values) => values));
});

test("three runes turn one after another, and each speaks of its own time", async ({ page }) => {
  await page.goto("./");
  await spread(page, "Three runes").check();
  await button(page, "Cast the runes").click();
  for (const [place, number] of [["What was", 8], ["What is", 1], ["What may come", 3]] as const) {
    await expect(page.getByText(place, { exact: true })).toBeVisible();
    await button(page, `Rune ${number}`).click();
  }
  await expect(names(page)).toHaveText(["Hagalaz", "Uruz", "Ansuz"]);
  const closings = [en.hagalaz.past, en.uruz.now, en.ansuz.ahead];
  await expect(page.locator(".closing")).toHaveText(closings);
  await expect(page.locator(".row .kind")).toHaveText(["What was", "What is", "What may come"]);
  await page.reload();
  await expect(page.locator(".closing")).toHaveText(closings);
  await page.getByRole("combobox", { name: "Language" }).selectOption("СНГ");
  await expect(page.locator(".closing")).toHaveText([cis.hagalaz.past, cis.uruz.now, cis.ansuz.ahead]);
});

test("the next stone waits until the last one has turned, and a turned one is not taken again", async ({ page }) => {
  await page.goto("./");
  await spread(page, "Two runes").check();
  await button(page, "Cast the runes").click();
  await button(page, "Rune 16").click();
  await page.locator(".picked .flip").evaluate((flip) => flip.getAnimations()[0]!.pause());
  await button(page, "Rune 3").click();
  await expect(page.locator(".picked")).toHaveCount(1);
  await expect(page.getByText("What is", { exact: true })).toBeVisible();
  await page.locator(".picked").evaluate((stone) => stone.getAnimations({ subtree: true }).forEach((motion) => motion.finish()));
  await expect(page.getByText("What may come", { exact: true })).toBeVisible();
  // Here the turned sixteenth find lies over the edge of the twenty-first.
  const cloth = (await page.locator(".casting").boundingBox())!;
  await page.mouse.click(cloth.x + (cloth.width * 215) / 366, cloth.y + (cloth.height * 311) / 434);
  await expect(page.locator(".picked")).toHaveCount(1);
  await button(page, "Rune 3").click();
  await expect(names(page)).toHaveCount(2);
});

test("a spread that was left halfway goes on where it was", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./#/about");
  await page.getByRole("link", { name: "Back to the table" }).click();
  await spread(page, "Two runes").check();
  await button(page, "Cast the runes").click();
  await button(page, "Rune 1").click();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About SiviDivi");
  await page.goForward();
  await expect(page.getByText("What may come", { exact: true })).toBeVisible();
  await expect(button(page, "Uruz")).toBeDisabled();
  await button(page, "Rune 2").click();
  await expect(names(page)).toHaveText(["Uruz", "Thurisaz"]);
});

test("each spread keeps its own runes until midnight or until somebody casts again", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await button(page, "Rune 8").click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hagalaz");
  await spread(page, "Two runes").focus();
  await page.keyboard.press("Space");
  await expect(spread(page, "Two runes")).toBeFocused();
  await button(page, "Cast the runes").click();
  await button(page, "Rune 1").click();
  // Also without the motion the rune can be seen. One stone is not an answer yet.
  await expect(page.locator(".picked .flip")).toHaveCSS("transform", /^matrix3d\(-1,/);
  await expect(names(page)).toHaveCount(0);
  await button(page, "Rune 2").click();
  await expect(names(page)).toHaveText(["Uruz", "Thurisaz"]);
  await expect(page.locator(".closing")).toHaveText([en.uruz.now, en.thurisaz.ahead]);
  await expect(button(page, "Cast the runes")).toHaveCount(0);
  await spread(page, "One rune").check();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hagalaz");
  await spread(page, "Two runes").check();
  await expect(names(page)).toHaveText(["Uruz", "Thurisaz"]);

  await button(page, "Cast again").click();
  await button(page, "Cast the runes").click();
  await button(page, "Rune 3").click();
  // About comes in between, and the cast goes on where it was.
  await page.goto("./#/about");
  await page.getByRole("link", { name: "Back to the table" }).click();
  await button(page, "Rune 4").click();
  await expect(names(page)).toHaveText(["Ansuz", "Raido"]);
  await spread(page, "One rune").check();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hagalaz");
  // Another spread is a way back to the reading too.
  await button(page, "Cast again").click();
  await spread(page, "Two runes").check();
  await expect(names(page)).toHaveText(["Ansuz", "Raido"]);
  await spread(page, "One rune").check();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hagalaz");
  await spread(page, "Two runes").check();
  await page.clock.setFixedTime(new Date(2026, 10, 16, 0, 1));
  await page.reload();
  await expect(button(page, "Cast the runes")).toBeVisible();
  await expect(spread(page, "Two runes")).toBeChecked();
});

for (const [name, count] of [["Two runes", 2], ["Three runes", 3]] as const)
  test(`${name.toLowerCase()} can be cast again, and a cast left halfway leaves the old ones alone`, async ({ page }) => {
    const first = ["Uruz", "Thurisaz", "Ansuz"].slice(0, count), second = ["Hagalaz", "Naudiz", "Isa"].slice(0, count);
    /** Turns some stones in a row. */
    const take = async (from: number, many: number) => {
      for (let i = 0; i < many; i++) await button(page, `Rune ${from + i}`).click();
    };
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("./");
    await spread(page, name).check();
    await button(page, "Cast the runes").click();
    await take(1, count);
    await expect(names(page)).toHaveText(first);

    await button(page, "Cast again").click();
    await button(page, "Cast the runes").click();
    await take(8, count - 1);
    await expect(page.locator(".picked")).toHaveCount(count - 1);
    await page.reload();
    await expect(names(page)).toHaveText(first);

    await button(page, "Cast again").click();
    await button(page, "Cast the runes").click();
    await take(8, count);
    await expect(names(page)).toHaveText(second);
    await page.reload();
    await expect(names(page)).toHaveText(second);
  });

test("a cast in one tab goes on when another tab has cast, and both show the last reading", async ({ page, context }) => {
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date(2026, 10, 15, 12));
  await other.addInitScript(() => (crypto.getRandomValues = (values) => values));
  for (const tab of [page, other]) {
    await tab.emulateMedia({ reducedMotion: "reduce" });
    await tab.goto("./");
    await spread(tab, "Three runes").check();
    await button(tab, "Cast the runes").click();
  }
  await button(other, "Rune 20").click();
  for (const number of [1, 2, 3]) await button(page, `Rune ${number}`).click();
  await expect(names(page)).toHaveText(["Uruz", "Thurisaz", "Ansuz"]);
  await expect(other.locator(".picked")).toHaveCount(1);
  for (const number of [21, 22]) await button(other, `Rune ${number}`).click();
  for (const tab of [page, other]) await expect(names(tab)).toHaveText(["Laguz", "Ingwaz", "Dagaz"]);
});

test("a carving that does not come shows its letter while the stone lies open", async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 10, 15, 12) });
  await page.route(/\/thurisaz-[^/]*\.avif$/, () => {});
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await spread(page, "Two runes").check();
  await button(page, "Cast the runes").click();
  await page.clock.runFor(7000);
  await button(page, "Rune 2").click();
  await expect(page.locator(".front b")).toHaveText("ᚦ");
  await expect(page.locator(".front b")).toHaveCSS("opacity", "1", { timeout: 900 });
});

test("a record that is not a whole spread leaves the table free", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("sividivi:1:runes.spread", "2");
    localStorage.setItem("sividivi:1:runes.two", JSON.stringify({ day: "2026-11-15", drawn: [{ rune: "isa" }, { rune: "fehu" }, { rune: "isa" }] }));
  });
  await page.goto("./");
  await expect(spread(page, "Two runes")).toBeChecked();
  await expect(button(page, "Cast the runes")).toBeVisible();
});
