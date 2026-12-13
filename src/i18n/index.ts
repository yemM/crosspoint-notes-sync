import { getLanguage } from "obsidian";
import { Strings, stringsFor } from "./strings";

export { format, stringsFor } from "./strings";
export type { Strings } from "./strings";

let current: Strings | undefined;

/** Strings for the current Obsidian language. */
export function t(): Strings {
	current ??= stringsFor(getLanguage());
	return current;
}
