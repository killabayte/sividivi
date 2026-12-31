import "@fontsource-variable/golos-text";
import "@fontsource-variable/source-serif-4";
import "@fontsource-variable/source-serif-4/wght-italic.css";
import "./style.css";
import "./header.css";
import { render } from "preact";
import { App } from "./app.tsx";
import { gather } from "./runes/stones.ts";

// Everybody asks for the same letters, so the host cannot tell the language from the files.
for (const face of ['1em "Source Serif 4 Variable"', 'italic 1em "Source Serif 4 Variable"', '1em "Golos Text Variable"'])
  document.fonts.load(face, "Aя").catch(() => {});

// So do the stones, before the page knows which of them it shows.
gather();

render(<App />, document.getElementById("app")!);
