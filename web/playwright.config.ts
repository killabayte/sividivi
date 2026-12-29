import { defineConfig } from "@playwright/test";

// The same path as on GitHub Pages, so an absolute address of a file fails here.
const site = "http://localhost:18090/sividivi/";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL: site, channel: "chrome", locale: "en-US", viewport: { width: 390, height: 844 } },
  webServer: { command: "npx vite preview --base /sividivi/ --port 18090 --strictPort", url: site },
});
