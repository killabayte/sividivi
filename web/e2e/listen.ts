import type { Page } from "@playwright/test";

export const nameOf = (address: string) => address.match(/assets\/([a-z]+(-reversed)?)-[^/]*\.avif$/)?.[1];
/** Every stone and carving the page asks for, in this order and as often as it does. */
export function listen(page: Page) {
  const asked: string[] = [];
  page.on("request", (request) => {
    const name = nameOf(request.url());
    if (name && !["pouch", "oats", "candle", "mandarin", "spruce"].includes(name)) asked.push(name);
  });
  return asked;
}
