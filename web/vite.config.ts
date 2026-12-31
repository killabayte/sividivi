import { defineConfig } from "vite";

// The page talks to its own address only. The development server needs more, so the policy joins the built page.
const policy = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  // Works under github.io/sividivi/ and under an own domain.
  base: "./",
  build: { assetsInlineLimit: 0, rollupOptions: { input: ["index.html", "biorhythms/index.html", "changes/index.html"] } },
  plugins: [
    {
      name: "content-policy",
      apply: "build",
      transformIndexHtml: () => [
        { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: policy }, injectTo: "head-prepend" },
      ],
    },
  ],
});
