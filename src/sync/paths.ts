// Paths in the sync engine are relative to the synced folder, use "/" and
// have no leading or trailing slash: "Drafts/chapter 1.md".

const SYNCED_EXTENSIONS = [".md", ".txt"];

/** Device-side copy suffix used when the user keeps both versions. */
export const CONFLICT_SUFFIX = "crosspoint";

export function isHiddenSegment(segment: string): boolean {
	return segment.startsWith(".");
}

/** True for a .md or .txt file outside hidden folders. */
export function isSyncedPath(relativePath: string): boolean {
	const segments = relativePath.split("/");
	if (segments.some((s) => s.length === 0 || isHiddenSegment(s))) return false;
	const name = segments[segments.length - 1] ?? "";
	const lower = name.toLowerCase();
	return SYNCED_EXTENSIONS.some((ext) => lower.endsWith(ext) && lower.length > ext.length);
}

/** "a/b/c.md" -> ["a", "a/b"] */
export function parentFolders(relativePath: string): string[] {
	const segments = relativePath.split("/");
	const folders: string[] = [];
	for (let i = 1; i < segments.length; i++) {
		folders.push(segments.slice(0, i).join("/"));
	}
	return folders;
}

/** Joins a root ("/Ecriture", "Notes/X4" or "") and a relative path. */
export function joinPath(root: string, relativePath: string): string {
	const trimmedRoot = root.replace(/\/+$/, "");
	if (relativePath.length === 0) return trimmedRoot;
	return trimmedRoot.length === 0 ? relativePath : `${trimmedRoot}/${relativePath}`;
}

/**
 * Name for the device copy kept next to a note: "a/note.md" becomes
 * "a/note (crosspoint).md", then "a/note (crosspoint 2).md" if taken.
 */
export function conflictCopyPath(relativePath: string, taken: ReadonlySet<string>): string {
	const slash = relativePath.lastIndexOf("/");
	const folder = slash >= 0 ? relativePath.slice(0, slash + 1) : "";
	const name = relativePath.slice(slash + 1);
	const dot = name.lastIndexOf(".");
	const base = dot > 0 ? name.slice(0, dot) : name;
	const ext = dot > 0 ? name.slice(dot) : "";
	for (let n = 1; ; n++) {
		const label = n === 1 ? CONFLICT_SUFFIX : `${CONFLICT_SUFFIX} ${n}`;
		const candidate = `${folder}${base} (${label})${ext}`;
		if (!taken.has(candidate)) return candidate;
	}
}
