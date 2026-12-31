import type { Language } from "../language.ts";
import type { Advice } from "./advice.ts";
import cisAdvice from "./cis.json" with { type: "json" };
import enAdvice from "./en.json" with { type: "json" };
import ukAdvice from "./uk.json" with { type: "json" };
import cis from "./words/cis.json" with { type: "json" };
import en from "./words/en.json" with { type: "json" };
import uk from "./words/uk.json" with { type: "json" };

export type Words = typeof en;
export const words: Record<Language, Words> = { en, uk, cis };
/** The keys are checked by a test over a whole life. */
export const advice = { en: enAdvice, uk: ukAdvice, cis: cisAdvice } as unknown as Record<Language, Advice>;
