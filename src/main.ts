import { Menu, Notice, Plugin, requestUrl } from "obsidian";
import { DeviceStore, normalizeDeviceFolder } from "./device/deviceStore";
import { DeviceHttpError, DeviceUnreachableError, HttpTransport, WebDavClient } from "./device/webdav";
import { format, t } from "./i18n";
import { formatReport } from "./report";
import { DEFAULT_DATA, historyKey, PluginData, SettingsTab } from "./settings";
import { Direction } from "./sync/plan";
import { applySync, MissingFolderError, prepareSync, Resolution } from "./sync/run";
import { ConflictModal } from "./ui/conflictModal";
import { normalizeVaultFolder, VaultStore } from "./vaultStore";

/** requestUrl has no timeout, and an absent device can hang a request for a long time. */
const REQUEST_TIMEOUT_MS = 15_000;

const requestUrlTransport: HttpTransport = async (request) => {
	let timer: number | undefined;
	const timeout = new Promise<never>((_, reject) => {
		timer = window.setTimeout(() => reject(new Error("timeout")), REQUEST_TIMEOUT_MS);
	});
	try {
		const response = await Promise.race([
			requestUrl({
				url: request.url,
				method: request.method,
				headers: request.headers,
				body: request.body,
				contentType: request.contentType,
				throw: false,
			}),
			timeout,
		]);
		return { status: response.status, body: response.arrayBuffer };
	} finally {
		window.clearTimeout(timer);
	}
};

export default class CrossPointNotesSync extends Plugin {
	data: PluginData = structuredClone(DEFAULT_DATA);
	private busy = false;

	async onload(): Promise<void> {
		const stored = ((await this.loadData()) ?? {}) as Partial<PluginData>;
		this.data = {
			settings: { ...DEFAULT_DATA.settings, ...stored.settings },
			history: stored.history ?? {},
		};

		const s = t();
		this.addCommand({ id: "copy-to-device", name: s.commandToDevice, callback: () => void this.exchange("toDevice") });
		this.addCommand({
			id: "fetch-from-device",
			name: s.commandFromDevice,
			callback: () => void this.exchange("fromDevice"),
		});
		this.addRibbonIcon("arrow-left-right", s.ribbonTooltip, (event) => {
			const menu = new Menu();
			menu.addItem((item) =>
				item
					.setTitle(s.commandToDevice)
					.setIcon("upload")
					.onClick(() => void this.exchange("toDevice")),
			);
			menu.addItem((item) =>
				item
					.setTitle(s.commandFromDevice)
					.setIcon("download")
					.onClick(() => void this.exchange("fromDevice")),
			);
			menu.showAtMouseEvent(event);
		});
		this.addSettingTab(new SettingsTab(this.app, this));
	}

	private async exchange(direction: Direction): Promise<void> {
		const s = t();
		const settings = this.data.settings;
		if (normalizeVaultFolder(settings.vaultFolder) === "" || settings.deviceFolder.trim() === "") {
			new Notice(s.noticeNotConfigured);
			return;
		}
		if (this.busy) {
			new Notice(s.noticeBusy);
			return;
		}
		this.busy = true;
		let progress = new Notice(s.noticeReading, 0);
		try {
			const client = new WebDavClient(settings.deviceAddress, requestUrlTransport);
			const stores = {
				vault: new VaultStore(this.app.vault, settings.vaultFolder),
				device: new DeviceStore(client, settings.deviceFolder),
			};
			const key = historyKey(settings);
			const prepared = await prepareSync(direction, stores, this.data.history[key] ?? {});

			let resolutions = new Map<string, Resolution>();
			if (prepared.conflicts.length > 0) {
				progress.hide();
				const chosen = await new ConflictModal(this.app, prepared.conflicts).choose();
				if (!chosen) {
					new Notice(s.noticeCancelled);
					return;
				}
				resolutions = chosen;
			}

			if (prepared.conflicts.length > 0) progress = new Notice(s.noticeWriting, 0);
			else progress.setMessage(s.noticeWriting);
			const report = await applySync(prepared, stores, resolutions);
			this.data.history[key] = report.baseline;
			await this.saveData(this.data);
			new Notice(formatReport(s, direction, report), 10_000);
		} catch (error) {
			new Notice(this.describeError(error), 10_000);
		} finally {
			progress.hide();
			this.busy = false;
		}
	}

	private describeError(error: unknown): string {
		const s = t();
		const settings = this.data.settings;
		if (error instanceof DeviceUnreachableError) {
			return format(s.noticeUnreachable, { address: settings.deviceAddress });
		}
		if (error instanceof MissingFolderError) {
			return error.side === "vault"
				? format(s.noticeVaultFolderMissing, { folder: normalizeVaultFolder(settings.vaultFolder) })
				: format(s.noticeDeviceFolderMissing, { folder: normalizeDeviceFolder(settings.deviceFolder) });
		}
		if (error instanceof DeviceHttpError) return format(s.noticeHttpError, { error: error.message });
		return error instanceof Error ? error.message : String(error);
	}
}
