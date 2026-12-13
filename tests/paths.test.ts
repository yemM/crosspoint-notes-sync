import { describe, expect, it } from "vitest";
import { conflictCopyPath, isSyncedPath, joinPath, parentFolders } from "../src/sync/paths";

describe("isSyncedPath", () => {
	it.each([
		["note.md", true],
		["Drafts/Chapter 1.MD", true],
		["todo.txt", true],
		["image.png", false],
		[".md", false],
		[".config/replacements.md", false],
		["a/.hidden.md", false],
		["a//b.md", false],
	])("%s -> %s", (path, expected) => {
		expect(isSyncedPath(path)).toBe(expected);
	});
});

it("lists parent folders", () => {
	expect(parentFolders("a/b/c.md")).toEqual(["a", "a/b"]);
	expect(parentFolders("c.md")).toEqual([]);
});

it("joins roots", () => {
	expect(joinPath("/Ecriture", "a.md")).toBe("/Ecriture/a.md");
	expect(joinPath("Notes/", "a.md")).toBe("Notes/a.md");
	expect(joinPath("", "a.md")).toBe("a.md");
});

describe("conflictCopyPath", () => {
	it("adds the suffix before the extension", () => {
		expect(conflictCopyPath("a/note.md", new Set())).toBe("a/note (crosspoint).md");
	});
	it("numbers further copies", () => {
		const taken = new Set(["note (crosspoint).md", "note (crosspoint 2).md"]);
		expect(conflictCopyPath("note.md", taken)).toBe("note (crosspoint 3).md");
	});
});
