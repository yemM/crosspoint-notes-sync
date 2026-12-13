// Decides what one run does with each file. Pure: no I/O.
//
// The device reports the same date for every file, so changes are found by
// comparing each side's content hash with the hash stored after the last
// exchange (the baseline).

export type Direction = "toDevice" | "fromDevice";

/** Relative path -> content hash at the last successful exchange. */
export type Baseline = Record<string, string>;

export type PlanKind =
	/** Copy from the source side to the target side. */
	| "send"
	/** Same content on both sides. */
	| "unchanged"
	/** Changed on both sides, or different with no baseline. */
	| "conflict"
	/** Was synced, now missing on one side (deleted or renamed). */
	| "orphan"
	/** New or changed only on the target side: the other action brings it. */
	| "pending";

export interface PlanEntry {
	path: string;
	kind: PlanKind;
}

/** Hash by relative path. */
export type HashIndex = ReadonlyMap<string, string>;

export interface PlanInput {
	direction: Direction;
	vault: HashIndex;
	device: HashIndex;
	baseline: Baseline;
}

export function planSync({ direction, vault, device, baseline }: PlanInput): PlanEntry[] {
	const source = direction === "toDevice" ? vault : device;
	const target = direction === "toDevice" ? device : vault;
	const paths = new Set<string>([...source.keys(), ...target.keys()]);
	const entries: PlanEntry[] = [];
	for (const path of [...paths].sort()) {
		entries.push({ path, kind: classify(source.get(path), target.get(path), baseline[path]) });
	}
	return entries;
}

function classify(source: string | undefined, target: string | undefined, base: string | undefined): PlanKind {
	if (source !== undefined && target === undefined) {
		// Deletions are never propagated, so a synced file that vanished from
		// the target is reported instead of being sent again.
		return base === undefined ? "send" : "orphan";
	}
	if (source === undefined) {
		return base === undefined ? "pending" : "orphan";
	}
	// Both sides have the file.
	if (source === target) return "unchanged";
	if (base === undefined) return "conflict";
	const sourceChanged = source !== base;
	const targetChanged = target !== base;
	if (sourceChanged && targetChanged) return "conflict";
	return sourceChanged ? "send" : "pending";
}
