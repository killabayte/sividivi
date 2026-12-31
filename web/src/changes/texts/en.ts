import type { Texts } from "../words.ts";

export const texts = Object.values(import.meta.glob<Texts>("./en/*.json", { eager: true, import: "default" }));
