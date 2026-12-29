import type { Language, Words } from "./language.ts";

/** A tab stays out of sight until its texts are complete in at least one language. */
export const tabs: { id: "runes" | "biorhythms" | "changes"; word: keyof Words; texts: Language[] }[] = [
  { id: "runes", word: "runes", texts: ["en", "uk", "cis"] },
  { id: "biorhythms", word: "biorhythms", texts: [] },
  { id: "changes", word: "changes", texts: [] },
];

export type Tab = (typeof tabs)[number]["id"];
export const ready = tabs.filter((tab) => tab.texts.length > 0);

/** The tab that the address names after `#`, otherwise the first one. */
export function tabOf(hash: string): Tab {
  const name = hash.replace(/^#\/?/, "").split("/")[0];
  return ready.find((tab) => tab.id === name)?.id ?? "runes";
}
