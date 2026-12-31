import type { Texts } from "../words.ts";

export const texts = Object.values(import.meta.glob<Texts>("./cis/*.json", { eager: true, import: "default" }));
