import { describe, expect, it } from "vitest";
import { DeviceStore } from "../src/device/deviceStore";
import { WebDavClient } from "../src/device/webdav";
import { Baseline } from "../src/sync/plan";
import { MissingFolderError, Resolution, applySync, prepareSync } from "../src/sync/run";
import { FakeDevice, MemoryStore } from "./fakeDevice";

function setup(vaultFiles: Record<string, string> = {}) {
	const device = new FakeDevice();
	const vault = new MemoryStore(new Map(Object.entries(vaultFiles)));
	const stores = { vault, device: new DeviceStore(new WebDavClient("crosspoint.local", device.transport), "/Ecriture") };
	return { device, vault, stores };
}

async function run(
	direction: "toDevice" | "fromDevice",
	stores: ReturnType<typeof setup>["stores"],
	baseline: Baseline,
	resolutions: Record<string, Resolution> = {},
) {
	const prepared = await prepareSync(direction, stores, baseline);
	return { prepared, report: await applySync(prepared, stores, new Map(Object.entries(resolutions))) };
}

describe("copy to device", () => {
	it("sends new files and records them", async () => {
		const { device, stores } = setup({ "a.md": "A", "Drafts/b.md": "B" });
		const { report } = await run("toDevice", stores, {});
		expect(report.sent).toEqual(["Drafts/b.md", "a.md"]);
		expect(device.files.get("/Ecriture/Drafts/b.md")).toBe("B");
		expect(Object.keys(report.baseline).sort()).toEqual(["Drafts/b.md", "a.md"]);
	});

	it("sends nothing on a second run", async () => {
		const { stores } = setup({ "a.md": "A" });
		const first = await run("toDevice", stores, {});
		const second = await run("toDevice", stores, first.report.baseline);
		expect(second.report.sent).toEqual([]);
		expect(second.report.unchanged).toBe(1);
	});

	it("leaves a file changed only on the device for Fetch", async () => {
		const { device, stores } = setup({ "a.md": "A" });
		const { report: first } = await run("toDevice", stores, {});
		device.files.set("/Ecriture/a.md", "A edited on device");
		const { report } = await run("toDevice", stores, first.baseline);
		expect(report.pending).toEqual(["a.md"]);
		expect(device.files.get("/Ecriture/a.md")).toBe("A edited on device");
	});

	it("never deletes, and reports orphans", async () => {
		const { device, vault, stores } = setup({ "a.md": "A" });
		const { report: first } = await run("toDevice", stores, {});
		vault.files.delete("a.md");
		const { report } = await run("toDevice", stores, first.baseline);
		expect(report.orphans).toEqual(["a.md"]);
		expect(device.files.has("/Ecriture/a.md")).toBe(true);
	});

	it("fails when the vault folder is missing", async () => {
		const { vault, stores } = setup();
		vault.exists = false;
		await expect(prepareSync("toDevice", stores, {})).rejects.toEqual(new MissingFolderError("vault"));
	});

	it("keeps going after a failed write and does not record it", async () => {
		const { device, stores } = setup({ "a.md": "A", "b.md": "B" });
		device.folders.add("/Ecriture");
		device.failingPuts.add("/Ecriture/a.md");
		const { report } = await run("toDevice", stores, {});
		expect(report.failed.map((f) => f.path)).toEqual(["a.md"]);
		expect(report.sent).toEqual(["b.md"]);
		expect(report.baseline["a.md"]).toBeUndefined();
	});
});

describe("fetch from device", () => {
	it("brings new and changed files into the vault", async () => {
		const { device, vault, stores } = setup({ "a.md": "A" });
		const { report: first } = await run("toDevice", stores, {});
		device.files.set("/Ecriture/a.md", "A2");
		device.addFile("/Ecriture/written on x4.md", "new");
		const { report } = await run("fromDevice", stores, first.baseline);
		expect(report.sent).toEqual(["a.md", "written on x4.md"]);
		expect(vault.files.get("a.md")).toBe("A2");
	});

	it("fails when the device folder is missing", async () => {
		const { stores } = setup();
		await expect(prepareSync("fromDevice", stores, {})).rejects.toEqual(new MissingFolderError("device"));
	});
});

describe("conflicts", () => {
	async function conflicted() {
		const ctx = setup({ "a.md": "base" });
		const { report } = await run("toDevice", ctx.stores, {});
		ctx.vault.files.set("a.md", "vault edit");
		ctx.device.files.set("/Ecriture/a.md", "device edit");
		return { ...ctx, baseline: report.baseline };
	}

	it("lists both versions", async () => {
		const { stores, baseline } = await conflicted();
		const prepared = await prepareSync("fromDevice", stores, baseline);
		expect(prepared.conflicts).toEqual([{ path: "a.md", vaultContent: "vault edit", deviceContent: "device edit" }]);
	});

	it.each([
		["vault", "vault edit", "vault edit"],
		["device", "device edit", "device edit"],
	] as const)("keeps the %s version", async (choice, vaultAfter, deviceAfter) => {
		const { device, vault, stores, baseline } = await conflicted();
		const { report } = await run("toDevice", stores, baseline, { "a.md": choice });
		expect(vault.files.get("a.md")).toBe(vaultAfter);
		expect(device.files.get("/Ecriture/a.md")).toBe(deviceAfter);
		const again = await run("toDevice", stores, report.baseline);
		expect(again.prepared.conflicts).toEqual([]);
	});

	it("keeps both versions", async () => {
		const { device, vault, stores, baseline } = await conflicted();
		const { report } = await run("fromDevice", stores, baseline, { "a.md": "both" });
		expect(report.copies).toEqual(["a (crosspoint).md"]);
		expect(vault.files.get("a (crosspoint).md")).toBe("device edit");
		expect(vault.files.get("a.md")).toBe("vault edit");
		expect(device.files.get("/Ecriture/a.md")).toBe("vault edit");
	});

	it("treats different files as conflicts on the first exchange", async () => {
		const { device, stores } = setup({ "a.md": "mine", "same.md": "same" });
		device.addFile("/Ecriture/a.md", "theirs");
		device.addFile("/Ecriture/same.md", "same");
		const prepared = await prepareSync("toDevice", stores, {});
		expect(prepared.conflicts.map((c) => c.path)).toEqual(["a.md"]);
		expect(prepared.entries.find((e) => e.path === "same.md")?.kind).toBe("unchanged");
	});
});

it("forgets files gone from both sides", async () => {
	const { stores } = setup();
	const { report } = await run("toDevice", stores, { "gone.md": "hash" });
	expect(report.baseline).toEqual({});
});
