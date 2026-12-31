import { expect, test, type Page } from "@playwright/test";
import cis from "../src/runes/cis.json" with { type: "json" };
import en from "../src/runes/en.json" with { type: "json" };
import uk from "../src/runes/uk.json" with { type: "json" };
import { ids, type Rune, type Text } from "../src/runes/runes.ts";

const all = (page: Page) => page.locator("main.library a[href^='#/runes/']");
const name = (page: Page) => page.getByRole("heading", { level: 1 });
const words = { "en-US": { library: "All runes", turn: "Turn the stone", texts: en }, "uk-UA": { library: "Усі руни", turn: "Перевернути руну", texts: uk }, "ru-RU": { library: "Все руны", turn: "Перевернуть руну", texts: cis } };

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

for (const [locale, { library, turn, texts }] of Object.entries(words))
  test.describe(locale, () => {
    test.use({ locale });
    test("every rune opens with its own legend, and fifteen tell another one when they are turned", async ({ page }) => {
      await page.goto("./");
      await page.getByRole("link", { name: library }).click();
      await expect(page).toHaveTitle(`SiviDivi · ${library}`);
      await expect(all(page)).toHaveText(ids.map((id) => (texts as Record<Rune, Text>)[id].name));
      let turned = 0;
      for (const id of ids) {
        const text: Text = (texts as Record<Rune, Text>)[id];
        await page.goto(`./#/runes/${id}`);
        await expect(name(page)).toHaveText(text.name);
        await expect(page.locator("article > p")).toHaveText(text.legend.split("\n\n"));
        const button = page.getByRole("button", { name: turn });
        await expect(button).toHaveCount(text.reversed ? 1 : 0);
        if (!text.reversed) continue;
        turned++;
        await button.click();
        await expect(page).toHaveURL(new RegExp(`#/runes/${id}/reversed$`));
        await expect(page.locator("article > p")).toHaveText(text.reversed.legend.split("\n\n"));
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

test("the host can't tell which rune is read", async ({ page }) => {
  await page.goto("./#/runes");
  await expect(page.locator(".library canvas")).toHaveCount(24);
  await expect(page.locator(".library .late")).toHaveCount(0);
  await page.goto("./#/runes/uruz");
  await expect(name(page)).toHaveText("Uruz");
  await page.evaluate(() => document.fonts.ready);
  const asked: string[] = [];
  page.on("request", (request) => asked.push(request.url()));
  for (const id of ids) {
    await page.goto(`./#/runes/${id}`);
    await expect(name(page)).toHaveText(en[id].name);
  }
  // The browser asks for the icon again at every address.
  expect(asked.filter((url) => !url.includes("/icon-"))).toEqual([]);
});
