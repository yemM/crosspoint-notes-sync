// Minimal WebDAV client for the CrossPoint file transfer server
// (src/network/WebDAVHandler.cpp in the firmware). Known server behavior:
// - PROPFIND supports depth 0 and 1 only; "infinity" is treated as 1.
// - every entry reports the same getlastmodified date;
// - any path segment starting with "." gets 403;
// - PUT into a missing folder fails with 500, so folders are made first;
// - MKCOL on an existing folder answers 405;
// - the server URL-decodes "+" as a space, so paths are fully encoded.

export interface HttpRequest {
	url: string;
	method: string;
	headers?: Record<string, string>;
	body?: string;
	contentType?: string;
}

export interface HttpResponse {
	status: number;
	body: ArrayBuffer;
}

/** Sends one request. Must resolve for every HTTP status, and reject only on network errors. */
export type HttpTransport = (request: HttpRequest) => Promise<HttpResponse>;

export interface DavEntry {
	/** Decoded absolute path without trailing slash, for example "/Ecriture/a.md". */
	path: string;
	isFolder: boolean;
	size: number;
}

export class DeviceHttpError extends Error {
	constructor(
		readonly method: string,
		readonly path: string,
		readonly status: number,
	) {
		super(`${method} ${path} failed with HTTP ${status}`);
		this.name = "DeviceHttpError";
	}
}

/** Error raised when the device cannot be reached at all. */
export class DeviceUnreachableError extends Error {
	constructor(readonly cause: unknown) {
		super("CrossPoint device unreachable");
		this.name = "DeviceUnreachableError";
	}
}

/** "crosspoint.local", "192.168.4.1/", "http://host:8080" -> "http://host[:port]" */
export function normalizeBaseUrl(address: string): string {
	let value = address.trim();
	if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
	return value.replace(/\/+$/, "");
}

export function encodePath(path: string): string {
	return path
		.split("/")
		.map((segment) => encodeURIComponent(segment))
		.join("/");
}

const XML_ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&apos;": "'" };

function decodeXmlText(text: string): string {
	return text.replace(/&(amp|lt|gt|quot|apos);/g, (m) => XML_ENTITIES[m] ?? m);
}

/** Turns an href (path or full URL, percent-encoded) into a decoded path. */
export function hrefToPath(href: string): string {
	let value = decodeXmlText(href.trim());
	value = value.replace(/^https?:\/\/[^/]+/i, "");
	let path: string;
	try {
		path = decodeURIComponent(value);
	} catch {
		path = value;
	}
	if (path.length > 1) path = path.replace(/\/+$/, "");
	return path.length === 0 ? "/" : path;
}

/** Parses a PROPFIND multistatus body. Tolerates any namespace prefix. */
export function parseMultistatus(xml: string): DavEntry[] {
	const entries: DavEntry[] = [];
	const responseRe = /<(?:[\w-]+:)?response\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?response>/g;
	for (const match of xml.matchAll(responseRe)) {
		const body = match[1] ?? "";
		const href = /<(?:[\w-]+:)?href\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?href>/.exec(body)?.[1];
		if (href === undefined) continue;
		const isFolder = /<(?:[\w-]+:)?collection\b[^>]*\/?>/.test(body);
		const length = /<(?:[\w-]+:)?getcontentlength\b[^>]*>\s*(\d+)\s*</.exec(body)?.[1];
		entries.push({ path: hrefToPath(href), isFolder, size: length ? Number(length) : 0 });
	}
	return entries;
}

export class WebDavClient {
	private readonly baseUrl: string;

	constructor(
		address: string,
		private readonly transport: HttpTransport,
	) {
		this.baseUrl = normalizeBaseUrl(address);
	}

	private async send(request: Omit<HttpRequest, "url"> & { path: string }): Promise<HttpResponse> {
		const { path, ...rest } = request;
		try {
			return await this.transport({ ...rest, url: this.baseUrl + encodePath(path) });
		} catch (error) {
			throw new DeviceUnreachableError(error);
		}
	}

	/** Lists a folder (depth 1, without the folder itself), or returns null if it does not exist. */
	async listFolder(path: string): Promise<DavEntry[] | null> {
		const response = await this.send({ method: "PROPFIND", path, headers: { Depth: "1" } });
		if (response.status === 404) return null;
		if (response.status !== 207) throw new DeviceHttpError("PROPFIND", path, response.status);
		const self = hrefToPath(path);
		return parseMultistatus(new TextDecoder("utf-8").decode(response.body)).filter((e) => e.path !== self);
	}

	/** Reads a file as UTF-8 text. */
	async readText(path: string): Promise<string> {
		const response = await this.send({ method: "GET", path });
		if (response.status !== 200) throw new DeviceHttpError("GET", path, response.status);
		return new TextDecoder("utf-8").decode(response.body);
	}

	async writeText(path: string, content: string): Promise<void> {
		const response = await this.send({
			method: "PUT",
			path,
			body: content,
			contentType: "text/plain; charset=utf-8",
		});
		if (response.status !== 201 && response.status !== 204) {
			throw new DeviceHttpError("PUT", path, response.status);
		}
	}

	/** Creates a folder. An existing folder is not an error. */
	async makeFolder(path: string): Promise<void> {
		const response = await this.send({ method: "MKCOL", path });
		if (response.status !== 201 && response.status !== 405) {
			throw new DeviceHttpError("MKCOL", path, response.status);
		}
	}
}
