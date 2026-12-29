// Bakes the drawn wood in /art into pictures: thousands of grain lines on 24 slips are too slow for a cheap phone.
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

/** The colours of a board, from its light to its dark side. */
const boards = { linen: ["#e6bc89", "#f0c995", "#deb27f", "#f0c995", "#ca955e"] };
const [width, height] = [440, 640];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
for (const [theme, colours] of Object.entries(boards)) {
  for (const cut of [1, 2, 3, 4]) {
    const grain = await readFile(new URL(`../../art/grain-${cut}.svg`, import.meta.url), "base64");
    const stops = colours.map((colour, i) => `<stop offset="${[0, 24, 53, 77, 100][i]}%" stop-color="${colour}"/>`).join("");
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 110 160" width="${width}" height="${height}">
      <linearGradient id="b" x1="0" y1="0" x2=".95" y2=".37">${stops}</linearGradient><path d="M0 0H110V160H0Z" fill="url(#b)"/>
      <image width="110" height="160" href="data:image/svg+xml;base64,${grain}"/></svg>`;
    const webp = await page.evaluate(
      async ([svg, width, height]) => {
        const image = new Image(width, height);
        image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
        await image.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width, height });
        canvas.getContext("2d", { alpha: false })!.drawImage(image, 0, 0, width, height);
        return canvas.toDataURL("image/webp", 0.72).split(",")[1]!;
      },
      [svg, width, height] as const,
    );
    await writeFile(new URL(`../src/art/${theme}-${cut}.webp`, import.meta.url), webp, "base64");
  }
}
await browser.close();
