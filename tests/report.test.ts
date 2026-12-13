import { describe, expect, it } from "vitest";
import { en } from "../src/i18n/en";
import { es } from "../src/i18n/es";
import { fr } from "../src/i18n/fr";
import { stringsFor } from "../src/i18n/strings";
import { formatReport } from "../src/report";
import { SyncReport } from "../src/sync/run";

const empty: SyncReport = {
	sent: [],
	unchanged: 0,
	orphans: [],
	pending: [],
	resolved: [],
	copies: [],
	failed: [],
	baseline: {},
};

describe("formatReport", () => {
	it("says up to date when nothing moved", () => {
		expect(formatReport(en, "toDevice", { ...empty, unchanged: 4 })).toBe("Already up to date.\n4 unchanged");
	});

	it("names the direction and lists a few files", () => {
		const text = formatReport(en, "fromDevice", {
			...empty,
			sent: ["a.md"],
			pending: ["1.md", "2.md", "3.md", "4.md", "5.md"],
		});
		expect(text).toBe("1 received\n5 newer in the vault, use Copy: 1.md, 2.md, 3.md and 2 more");
	});
});

describe("translations", () => {
	it("picks the language from the code", () => {
		expect(stringsFor("fr")).toBe(fr);
		expect(stringsFor("es-419")).toBe(es);
		expect(stringsFor("de")).toBe(en);
	});

	it.each([
		["fr", fr],
		["es", es],
	])("%s keeps every placeholder", (_, strings) => {
		const placeholders = (text: string) => [...text.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort();
		for (const [key, text] of Object.entries(en)) {
			expect(placeholders(strings[key as keyof typeof en]), key).toEqual(placeholders(text));
		}
	});
});
