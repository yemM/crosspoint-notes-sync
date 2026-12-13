import { describe, expect, it } from "vitest";
import { DeviceStore, normalizeDeviceFolder } from "../src/device/deviceStore";
import { DeviceUnreachableError, WebDavClient, hrefToPath, normalizeBaseUrl, parseMultistatus } from "../src/device/webdav";
import { FakeDevice } from "./fakeDevice";

function setup() {
	const device = new FakeDevice();
	const client = new WebDavClient("crosspoint.local", device.transport);
	return { device, client };
}

describe("addresses and paths", () => {
	it("normalizes the device address", () => {
		expect(normalizeBaseUrl("crosspoint.local")).toBe("http://crosspoint.local");
		expect(normalizeBaseUrl(" 192.168.4.1/ ")).toBe("http://192.168.4.1");
		expect(normalizeBaseUrl("http://host:8080/")).toBe("http://host:8080");
	});
	it("normalizes the device folder", () => {
		expect(normalizeDeviceFolder("Ecriture/")).toBe("/Ecriture");
		expect(normalizeDeviceFolder("")).toBe("/");
	});
	it("decodes hrefs", () => {
		expect(hrefToPath("/Ecriture/caf%C3%A9%20noir.md")).toBe("/Ecriture/café noir.md");
		expect(hrefToPath("http://h/a/b/")).toBe("/a/b");
		expect(hrefToPath("/a+b.md")).toBe("/a+b.md");
	});
	it("parses other namespace prefixes", () => {
		const xml =
			'<d:multistatus xmlns:d="DAV:"><d:response><d:href>/x/</d:href><d:propstat><d:prop><d:resourcetype><d:collection /></d:resourcetype></d:prop></d:propstat></d:response></d:multistatus>';
		expect(parseMultistatus(xml)).toEqual([{ path: "/x", isFolder: true, size: 0 }]);
	});
});

describe("DeviceStore", () => {
	it("walks subfolders and keeps only synced files", async () => {
		const { device, client } = setup();
		device.addFile("/Ecriture/a.md", "A");
		device.addFile("/Ecriture/Drafts/b.txt", "B");
		device.addFile("/Ecriture/Drafts/deep/c.md", "C");
		device.addFile("/Ecriture/cover.png", "png");
		device.addFile("/Ecriture/.config/replacements.md", "hidden");
		device.addFile("/Other/z.md", "Z");
		const store = new DeviceStore(client, "/Ecriture");
		expect(await store.rootExists()).toBe(true);
		expect(await store.list()).toEqual(["Drafts/b.txt", "Drafts/deep/c.md", "a.md"]);
		expect(device.requests.some((r) => r.includes(".config"))).toBe(false);
	});

	it("reports a missing root", async () => {
		const { client } = setup();
		expect(await new DeviceStore(client, "/Ecriture").rootExists()).toBe(false);
	});

	it("creates missing folders before writing", async () => {
		const { device, client } = setup();
		const store = new DeviceStore(client, "/Notes/X4");
		await store.write("Drafts/new note.md", "hello");
		expect(device.files.get("/Notes/X4/Drafts/new note.md")).toBe("hello");
		expect(device.folders.has("/Notes")).toBe(true);
	});

	it("round-trips names the firmware decodes specially", async () => {
		const { device, client } = setup();
		const store = new DeviceStore(client, "/");
		for (const name of ["a+b.md", "50% off.md", "#1 ?.md", "été & hiver.md"]) {
			await store.write(name, name);
		}
		expect(await store.list()).toEqual(["#1 ?.md", "50% off.md", "a+b.md", "été & hiver.md"]);
		for (const name of await store.list()) expect(await store.read(name)).toBe(name);
		expect([...device.files.keys()]).toContain("/a+b.md");
	});

	it("keeps UTF-8 content intact", async () => {
		const { client } = setup();
		const store = new DeviceStore(client, "/Ecriture");
		await store.write("é.md", "Œuvre — « guillemets » 🙂");
		expect(await store.read("é.md")).toBe("Œuvre — « guillemets » 🙂");
	});

	it("reports an unreachable device", async () => {
		const { device, client } = setup();
		device.offline = true;
		await expect(new DeviceStore(client, "/").rootExists()).rejects.toBeInstanceOf(DeviceUnreachableError);
	});
});
