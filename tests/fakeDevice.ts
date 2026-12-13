// In-memory stand-in for the CrossPoint WebDAV server. It copies the firmware
// behavior the plugin depends on (src/network/WebDAVHandler.cpp).

import { HttpRequest, HttpResponse, HttpTransport } from "../src/device/webdav";

const FIXED_DATE = "Sat, 01 Jan 2000 00:00:00 GMT";

export class FakeDevice {
	/** Absolute folder paths, "/" always exists. */
	readonly folders = new Set<string>(["/"]);
	/** Absolute file path -> content. */
	readonly files = new Map<string, string>();
	readonly requests: string[] = [];
	offline = false;
	/** Paths whose PUT answers 500 (disk full, SD error). */
	readonly failingPuts = new Set<string>();

	addFile(path: string, content: string): void {
		const segments = path.split("/").filter(Boolean);
		for (let i = 1; i < segments.length; i++) this.folders.add(`/${segments.slice(0, i).join("/")}`);
		this.files.set(path, content);
	}

	readonly transport: HttpTransport = async (request) => {
		if (this.offline) throw new Error("net::ERR_CONNECTION_REFUSED");
		const path = this.requestPath(request.url);
		this.requests.push(`${request.method} ${path}`);
		if (path.split("/").some((s) => s.startsWith("."))) return reply(403, "Forbidden");
		switch (request.method) {
			case "PROPFIND":
				return this.propfind(path, request);
			case "GET":
				if (this.folders.has(path)) return reply(405, "Method Not Allowed");
				return this.files.has(path) ? reply(200, this.files.get(path) ?? "") : reply(404, "Not Found");
			case "PUT":
				return this.put(path, request.body ?? "");
			case "MKCOL":
				if (this.folders.has(path) || this.files.has(path)) return reply(405, "Already exists");
				if (!this.folders.has(parentOf(path))) return reply(409, "Parent directory does not exist");
				this.folders.add(path);
				return reply(201, "");
			default:
				return reply(405, "Method Not Allowed");
		}
	};

	private requestPath(url: string): string {
		const raw = url.replace(/^https?:\/\/[^/]+/, "");
		// Arduino WebServer::urlDecode turns "+" into a space before "%XX" decoding.
		const decoded = decodeURIComponent(raw.replace(/\+/g, " "));
		const path = decoded.length > 1 ? decoded.replace(/\/+$/, "") : decoded;
		return path.length === 0 ? "/" : path;
	}

	private propfind(path: string, request: HttpRequest): HttpResponse {
		const isFolder = this.folders.has(path);
		if (!isFolder && !this.files.has(path)) return reply(404, "Not Found");
		const depth = request.headers?.Depth === "0" ? 0 : 1;
		let xml = '<?xml version="1.0" encoding="utf-8"?>\n<D:multistatus xmlns:D="DAV:">\n';
		xml += entry(path, isFolder, this.files.get(path)?.length ?? 0);
		if (isFolder && depth > 0) {
			for (const child of this.children(path)) {
				xml += entry(child, this.folders.has(child), this.files.get(child)?.length ?? 0);
			}
		}
		xml += "</D:multistatus>\n";
		return reply(207, xml);
	}

	private children(folder: string): string[] {
		const prefix = folder === "/" ? "/" : `${folder}/`;
		const all = [...this.folders, ...this.files.keys()];
		return all.filter((p) => p !== folder && p.startsWith(prefix) && !p.slice(prefix.length).includes("/"));
	}

	private put(path: string, body: string): HttpResponse {
		if (!this.folders.has(parentOf(path)) || this.folders.has(path) || this.failingPuts.has(path)) {
			return reply(500, "Write failed - incomplete upload or disk full");
		}
		const existed = this.files.has(path);
		this.files.set(path, body);
		return reply(existed ? 204 : 201, "");
	}
}

function parentOf(path: string): string {
	const slash = path.lastIndexOf("/");
	return slash <= 0 ? "/" : path.slice(0, slash);
}

/** Same escaping as WebDAVHandler::urlEncodePath. */
function firmwareEncode(path: string): string {
	let out = "";
	for (const byte of new TextEncoder().encode(path)) {
		const c = String.fromCharCode(byte);
		if (c === " ") out += "%20";
		else if (c === "%") out += "%25";
		else if (c === "#") out += "%23";
		else if (c === "?") out += "%3F";
		else if (c === "&") out += "%26";
		else if (byte > 127) out += `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
		else out += c;
	}
	return out;
}

function entry(path: string, isFolder: boolean, size: number): string {
	let href = firmwareEncode(path);
	if (isFolder && !href.endsWith("/")) href += "/";
	const type = isFolder
		? "<D:resourcetype><D:collection/></D:resourcetype>"
		: `<D:resourcetype/><D:getcontentlength>${size}</D:getcontentlength><D:getcontenttype>text/plain</D:getcontenttype>`;
	return `<D:response><D:href>${href}</D:href><D:propstat><D:prop>${type}<D:getlastmodified>${FIXED_DATE}</D:getlastmodified></D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>\n`;
}

function reply(status: number, text: string): HttpResponse {
	const bytes = new TextEncoder().encode(text);
	return { status, body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
}

/** In-memory vault side for engine tests. */
export class MemoryStore {
	constructor(
		readonly files = new Map<string, string>(),
		public exists = true,
	) {}

	rootExists(): Promise<boolean> {
		return Promise.resolve(this.exists);
	}

	list(): Promise<string[]> {
		return Promise.resolve([...this.files.keys()].sort());
	}

	read(path: string): Promise<string> {
		const content = this.files.get(path);
		return content === undefined ? Promise.reject(new Error(`missing ${path}`)) : Promise.resolve(content);
	}

	write(path: string, content: string): Promise<void> {
		this.exists = true;
		this.files.set(path, content);
		return Promise.resolve();
	}
}
