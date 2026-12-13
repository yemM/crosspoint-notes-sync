import { normalizePath, TFile, TFolder, Vault } from "obsidian";
import { isSyncedPath, joinPath } from "./sync/paths";
import { NoteStore } from "./sync/run";

/** Normalizes a vault folder setting: "/Notes/X4/" -> "Notes/X4". */
export function normalizeVaultFolder(folder: string): string {
	const trimmed = folder.trim().replace(/^\/+|\/+$/g, "");
	return trimmed.length === 0 ? "" : normalizePath(trimmed);
}

/** The synced folder of the vault. */
export class VaultStore implements NoteStore {
	private readonly root: string;

	constructor(
		private readonly vault: Vault,
		folder: string,
	) {
		this.root = normalizeVaultFolder(folder);
	}

	private absolute(relativePath: string): string {
		return normalizePath(joinPath(this.root, relativePath));
	}

	rootExists(): Promise<boolean> {
		return Promise.resolve(this.root === "" || this.vault.getAbstractFileByPath(this.root) instanceof TFolder);
	}

	list(): Promise<string[]> {
		// Walk only the synced folder, not the whole vault.
		const folder = this.root === "" ? this.vault.getRoot() : this.vault.getFolderByPath(this.root);
		if (!folder) return Promise.resolve([]);
		const prefix = this.root === "" ? "" : `${this.root}/`;
		const files: string[] = [];
		Vault.recurseChildren(folder, (file) => {
			if (!(file instanceof TFile)) return;
			const relative = file.path.slice(prefix.length);
			if (isSyncedPath(relative)) files.push(relative);
		});
		return Promise.resolve(files.sort());
	}

	read(path: string): Promise<string> {
		const file = this.vault.getAbstractFileByPath(this.absolute(path));
		if (!(file instanceof TFile)) return Promise.reject(new Error(`not a file: ${path}`));
		return this.vault.read(file);
	}

	async write(path: string, content: string): Promise<void> {
		const target = this.absolute(path);
		const existing = this.vault.getAbstractFileByPath(target);
		if (existing instanceof TFile) {
			await this.vault.modify(existing, content);
			return;
		}
		const slash = target.lastIndexOf("/");
		if (slash > 0) await this.ensureFolder(target.slice(0, slash));
		await this.vault.create(target, content);
	}

	private async ensureFolder(path: string): Promise<void> {
		const existing = this.vault.getAbstractFileByPath(path);
		if (existing instanceof TFolder) return;
		if (existing) throw new Error(`a file is in the way: ${path}`);
		const slash = path.lastIndexOf("/");
		if (slash > 0) await this.ensureFolder(path.slice(0, slash));
		await this.vault.createFolder(path);
	}
}
