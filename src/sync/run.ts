// Runs one exchange between the vault and the device: read both sides, plan,
// then apply once the user has resolved the conflicts.

import { hashText } from "./hash";
import { conflictCopyPath } from "./paths";
import { Baseline, Direction, PlanEntry, planSync } from "./plan";

/** One side of the exchange. Paths are relative to the synced folder. */
export interface NoteStore {
	/** False when the synced folder itself does not exist. */
	rootExists(): Promise<boolean>;
	/** Relative paths of the synced files (.md/.txt outside hidden folders). */
	list(): Promise<string[]>;
	read(path: string): Promise<string>;
	/** Creates or replaces the file, creating missing folders. */
	write(path: string, content: string): Promise<void>;
}

export type Side = "vault" | "device";

export class MissingFolderError extends Error {
	constructor(readonly side: Side) {
		super(`${side} folder not found`);
		this.name = "MissingFolderError";
	}
}

export interface Conflict {
	path: string;
	vaultContent: string;
	deviceContent: string;
}

/** How the user settles a conflict. */
export type Resolution = "vault" | "device" | "both";

export interface PreparedSync {
	direction: Direction;
	entries: PlanEntry[];
	conflicts: Conflict[];
	/** Files and hashes read during preparation, reused when applying. */
	vault: Map<string, { content: string; hash: string }>;
	device: Map<string, { content: string; hash: string }>;
	baseline: Baseline;
}

export interface SyncReport {
	sent: string[];
	unchanged: number;
	orphans: string[];
	pending: string[];
	/** Conflicts written as the user chose. */
	resolved: string[];
	/** Vault copies made for "keep both". */
	copies: string[];
	failed: { path: string; error: string }[];
	baseline: Baseline;
}

export interface Stores {
	vault: NoteStore;
	device: NoteStore;
}

async function snapshot(store: NoteStore): Promise<Map<string, { content: string; hash: string }>> {
	const files = new Map<string, { content: string; hash: string }>();
	// Sequential on purpose: the device web server handles one request at a time.
	for (const path of await store.list()) {
		const content = await store.read(path);
		files.set(path, { content, hash: await hashText(content) });
	}
	return files;
}

export async function prepareSync(direction: Direction, stores: Stores, baseline: Baseline): Promise<PreparedSync> {
	// The source folder must exist. A missing target folder is created on write.
	const sourceSide: Side = direction === "toDevice" ? "vault" : "device";
	const targetSide: Side = direction === "toDevice" ? "device" : "vault";
	if (!(await stores[sourceSide].rootExists())) throw new MissingFolderError(sourceSide);
	const targetExists = await stores[targetSide].rootExists();

	const sourceFiles = await snapshot(stores[sourceSide]);
	const targetFiles = targetExists ? await snapshot(stores[targetSide]) : new Map<string, { content: string; hash: string }>();
	const vault = direction === "toDevice" ? sourceFiles : targetFiles;
	const device = direction === "toDevice" ? targetFiles : sourceFiles;

	const hashes = (files: Map<string, { hash: string }>) => new Map([...files].map(([p, f]) => [p, f.hash]));
	const entries = planSync({ direction, vault: hashes(vault), device: hashes(device), baseline });
	const conflicts = entries
		.filter((e) => e.kind === "conflict")
		.map((e) => ({
			path: e.path,
			vaultContent: vault.get(e.path)?.content ?? "",
			deviceContent: device.get(e.path)?.content ?? "",
		}));
	return { direction, entries, conflicts, vault, device, baseline };
}

export async function applySync(
	prepared: PreparedSync,
	stores: Stores,
	resolutions: ReadonlyMap<string, Resolution>,
): Promise<SyncReport> {
	const { direction, vault, device } = prepared;
	const baseline: Baseline = { ...prepared.baseline };
	const report: SyncReport = {
		sent: [],
		unchanged: 0,
		orphans: [],
		pending: [],
		resolved: [],
		copies: [],
		failed: [],
		baseline,
	};
	const takenVaultPaths = new Set(vault.keys());

	const fileOf = (side: Side, path: string) => {
		const file = (side === "vault" ? vault : device).get(path);
		if (!file) throw new Error(`no ${side} content for ${path}`);
		return file;
	};

	// Copies one side's version to the other and records it as the baseline.
	const copy = async (from: Side, path: string) => {
		const file = fileOf(from, path);
		await stores[from === "vault" ? "device" : "vault"].write(path, file.content);
		baseline[path] = file.hash;
	};

	for (const entry of prepared.entries) {
		const { path } = entry;
		try {
			switch (entry.kind) {
				case "send":
					await copy(direction === "toDevice" ? "vault" : "device", path);
					report.sent.push(path);
					break;
				case "unchanged":
					baseline[path] = fileOf("vault", path).hash;
					report.unchanged++;
					break;
				case "orphan":
					report.orphans.push(path);
					break;
				case "pending":
					report.pending.push(path);
					break;
				case "conflict": {
					const choice = resolutions.get(path);
					if (!choice) throw new Error("conflict without a resolution");
					if (choice === "both") {
						const copyPath = conflictCopyPath(path, takenVaultPaths);
						await stores.vault.write(copyPath, fileOf("device", path).content);
						takenVaultPaths.add(copyPath);
						report.copies.push(copyPath);
						await copy("vault", path);
					} else {
						await copy(choice, path);
					}
					report.resolved.push(path);
					break;
				}
			}
		} catch (error) {
			report.failed.push({ path, error: error instanceof Error ? error.message : String(error) });
		}
	}

	// Forget files gone from both sides.
	for (const path of Object.keys(baseline)) {
		if (!vault.has(path) && !device.has(path)) delete baseline[path];
	}
	return report;
}
