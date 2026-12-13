import { en, Strings } from "./en";
import { es } from "./es";
import { fr } from "./fr";

const LANGUAGES: Record<string, Strings> = { en, fr, es };

/** Strings for a language code such as "fr" or "es-419"; English otherwise. */
export function stringsFor(language: string): Strings {
	const base = language.toLowerCase().split(/[-_]/)[0] ?? "en";
	return LANGUAGES[base] ?? en;
}

/** Replaces {name} placeholders. */
export function format(template: string, values: Record<string, string | number>): string {
	return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export type { Strings };
