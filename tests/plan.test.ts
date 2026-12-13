import { describe, expect, it } from "vitest";
import { Baseline, Direction, planSync } from "../src/sync/plan";

function kindOf(
	direction: Direction,
	vault: string | undefined,
	device: string | undefined,
	base: string | undefined,
): string | undefined {
	const index = (hash: string | undefined) => new Map(hash === undefined ? [] : [["a.md", hash]]);
	const baseline: Baseline = base === undefined ? {} : { "a.md": base };
	return planSync({ direction, vault: index(vault), device: index(device), baseline })[0]?.kind;
}

describe("planSync, copy to device", () => {
	it.each([
		// vault, device, baseline, expected
		["v1", undefined, undefined, "send"],
		["v1", undefined, "v1", "orphan"],
		[undefined, "d1", undefined, "pending"],
		[undefined, "d1", "d1", "orphan"],
		["x", "x", undefined, "unchanged"],
		["x", "x", "old", "unchanged"],
		["v1", "d1", undefined, "conflict"],
		["v2", "b", "b", "send"],
		["b", "d2", "b", "pending"],
		["v2", "d2", "b", "conflict"],
	] as const)("vault=%s device=%s base=%s -> %s", (vault, device, base, expected) => {
		expect(kindOf("toDevice", vault, device, base)).toBe(expected);
	});
});

describe("planSync, fetch from device", () => {
	it.each([
		[undefined, "d1", undefined, "send"],
		[undefined, "d1", "d1", "orphan"],
		["v1", undefined, undefined, "pending"],
		["v1", undefined, "v1", "orphan"],
		["b", "d2", "b", "send"],
		["v2", "b", "b", "pending"],
		["v2", "d2", "b", "conflict"],
		["v1", "d1", undefined, "conflict"],
	] as const)("vault=%s device=%s base=%s -> %s", (vault, device, base, expected) => {
		expect(kindOf("fromDevice", vault, device, base)).toBe(expected);
	});
});

it("plans every path once, sorted", () => {
	const plan = planSync({
		direction: "toDevice",
		vault: new Map([
			["b.md", "1"],
			["a.md", "1"],
		]),
		device: new Map([["a.md", "1"]]),
		baseline: {},
	});
	expect(plan).toEqual([
		{ path: "a.md", kind: "unchanged" },
		{ path: "b.md", kind: "send" },
	]);
});
