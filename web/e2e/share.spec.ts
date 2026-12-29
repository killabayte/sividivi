import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string) => page.getByRole("button", { name });

async function draw(page: Page) {
  await page.goto("./");
  await button(page, "Cast the runes").click();
  await page.getByRole("button", { name: "Rune 8", exact: true }).click();
  await expect(page.getByText("Rune of the day")).toBeVisible();
}

/** Width and height as the browser reads them from the file. */
const sizeOf = (page: Page, data: string) =>
  page.evaluate(async (address) => {
    const img = new Image();
    img.src = address;
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  }, `data:image/jpeg;base64,${data}`);

test("a phone gets the picture in its share menu, and nothing about the reading leaves the page", async ({ page, baseURL }) => {
  const asked: string[] = [];
  page.on("request", (request) => {
    if (/^(data|blob):/.test(request.url())) return;
    asked.push(`${request.method()} ${request.url()}`);
    expect(request.postData()).toBeNull();
  });
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async (what) => {
      const [file] = what!.files!;
      const bytes = new Uint8Array(await file!.arrayBuffer());
      Object.assign(window, {
        shared: { keys: Object.keys(what!), name: file!.name, type: file!.type, data: btoa(bytes.reduce((all, byte) => all + String.fromCharCode(byte), "")) },
      });
    };
  });
  await draw(page);
  await button(page, "Share the picture").click();
  await page.waitForFunction(() => "shared" in window);
  const shared = await page.evaluate(() => (window as unknown as { shared: { keys: string[]; name: string; type: string; data: string } }).shared);
  expect(shared.keys).toEqual(["files"]);
  expect(shared.name).toMatch(/^SiviDivi-[a-z]+\.jpg$/);
  expect(shared.type).toBe("image/jpeg");
  expect(await sizeOf(page, shared.data)).toEqual([1080, 1350]);

  // The page itself and its files with a fixed name, whatever was drawn.
  const files = new RegExp(`^GET ${baseURL}(assets/[\\w-]+\\.(js|css|svg|webp|woff2))?$`);
  for (const request of asked) expect(request).toMatch(files);
  const rune = shared.name.slice("SiviDivi-".length, -".jpg".length);
  expect(asked.filter((request) => request.includes(rune))).toEqual([]);
  // Every kind of wood is asked for, so the list does not tell which slip it was.
  expect(new Set(asked.filter((request) => /linen-\d/.test(request)))).toHaveProperty("size", 4);
});

test("a browser without the menu saves the picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => Object.defineProperty(navigator, "canShare", { value: undefined }));
  await draw(page);
  const [saved] = await Promise.all([page.waitForEvent("download"), button(page, "Save the picture").click()]);
  expect(saved.suggestedFilename()).toMatch(/^SiviDivi-[a-z]+\.jpg$/);
});

test("a closed share menu is an answer, a broken one saves the picture", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    navigator.canShare = () => true;
    let first = true;
    navigator.share = async () => {
      const name = first ? "AbortError" : "NotAllowedError";
      first = false;
      throw new DOMException("", name);
    };
  });
  const saved: string[] = [];
  page.on("download", (download) => saved.push(download.suggestedFilename()));
  await draw(page);
  await button(page, "Share the picture").click();
  await page.waitForTimeout(300);
  expect(saved).toEqual([]);
  await button(page, "Share the picture").click();
  await expect.poll(() => saved.length).toBe(1);
});

test("About opens from the table and from a reading, and leads back", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./");
  await page.getByRole("link", { name: "About" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page).toHaveTitle("About SiviDivi");
  await page.getByRole("combobox").selectOption("СНГ");
  await expect(page).toHaveTitle("О SiviDivi");
  await page.getByRole("combobox").selectOption("English");
  await page.getByRole("link", { name: "Back to the table" }).click();
  await expect(button(page, "Cast the runes")).toBeVisible();

  await draw(page);
  const mine = await page.getByRole("heading", { level: 1 }).innerText();
  await page.getByRole("link", { name: "About" }).click();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(mine);
});
