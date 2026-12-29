import { defineConfig } from "@playwright/test";

const site = "http://localhost:18090/";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  timeout: 20_000,
  use: { baseURL: site, channel: "chrome", locale: "ru-RU", viewport: { width: 390, height: 844 } },
  webServer: { command: "npx vite preview --port 18090 --strictPort", url: site },
});
