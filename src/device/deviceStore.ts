import { isHiddenSegment, isSyncedPath, joinPath, parentFolders } from "../sync/paths";
import { NoteStore } from "../sync/run";
import { WebDavClient } from "./webdav";

/** Normalizes a device folder: "Ecriture/" -> "/Ecriture", "" -> "/". */
export function normalizeDeviceFolder(folder: string): string {
	const trimmed = folder.trim().replace(/^\/+|\/+$/g, "");
	return trimmed.length === 0 ? "/" : `/${trimmed}`;
}

/** The synced folder on the device, seen through WebDAV. */
export class DeviceStore implements NoteStore {
	private readonly root: string;
	/** Folders known to exist, as absolute device paths. */
	private readonly knownFolders = new Set<string>();

	constructor(
		private readonly client: WebDavClient,
		folder: string,
	) {
		this.root = normalizeDeviceFolder(folder);
	}

	private absolute(relativePath: string): string {
		return this.root === "/" ? `/${relativePath}` : joinPath(this.root, relativePath);
	}

	async rootExists(): Promise<boolean> {
		const entries = await this.client.listFolder(this.root);
		if (entries === null) return false;
		this.knownFolders.add(this.root);
		return true;
	}

	async list(): Promise<string[]> {
		const files: string[] = [];
		const prefix = this.root === "/" ? "/" : `${this.root}/`;
		// The server only lists one level per request, so walk folder by folder.
		const queue = [this.root];
		while (queue.length > 0) {
			const folder = queue.shift() as string;
			const entries = await this.client.listFolder(folder);
			if (entries === null) continue;
			this.knownFolders.add(folder);
			for (const entry of entries) {
				if (!entry.path.startsWith(prefix)) continue;
				const relative = entry.path.slice(prefix.length);
				const name = relative.slice(relative.lastIndexOf("/") + 1);
				if (isHiddenSegment(name)) continue;
				if (entry.isFolder) {
					queue.push(entry.path);
				} else if (isSyncedPath(relative)) {
					files.push(relative);
				}
			}
		}
		return files.sort();
	}

	read(path: string): Promise<string> {
		return this.client.readText(this.absolute(path));
	}

	async write(path: string, content: string): Promise<void> {
		await this.ensureFolder(this.root);
		for (const folder of parentFolders(path)) {
			await this.ensureFolder(this.absolute(folder));
		}
		await this.client.writeText(this.absolute(path), content);
	}

	private async ensureFolder(absolutePath: string): Promise<void> {
		if (absolutePath === "/" || this.knownFolders.has(absolutePath)) return;
		// Create missing ancestors of the root first ("/a/b" needs "/a").
		const slash = absolutePath.lastIndexOf("/");
		if (slash > 0) await this.ensureFolder(absolutePath.slice(0, slash));
		await this.client.makeFolder(absolutePath);
		this.knownFolders.add(absolutePath);
	}
}
