import { AbstractInputSuggest, App, Notice, PluginSettingTab, Setting, TFolder } from "obsidian";
import { normalizeDeviceFolder } from "./device/deviceStore";
import { t } from "./i18n";
import type CrossPointNotesSync from "./main";
import { Baseline } from "./sync/plan";
import { normalizeVaultFolder } from "./vaultStore";

/** mDNS name the device announces when it joins a network. */
export const NETWORK_ADDRESS = "crosspoint.local";
/** ESP32 default soft-AP address, used by the device hotspot. */
export const HOTSPOT_ADDRESS = "192.168.4.1";

export interface Settings {
	vaultFolder: string;
	deviceFolder: string;
	deviceAddress: string;
}

export interface PluginData {
	settings: Settings;
	/** Baselines by folder pair, so changing a folder starts a fresh history. */
	history: Record<string, Baseline>;
}

export const DEFAULT_DATA: PluginData = {
	settings: { vaultFolder: "", deviceFolder: "", deviceAddress: NETWORK_ADDRESS },
	history: {},
};

export function historyKey(settings: Settings): string {
	return `${normalizeVaultFolder(settings.vaultFolder)}\n${normalizeDeviceFolder(settings.deviceFolder)}`;
}

class FolderSuggest extends AbstractInputSuggest<TFolder> {
	constructor(
		app: App,
		private readonly input: HTMLInputElement,
		private readonly onPick: (path: string) => void,
	) {
		super(app, input);
	}

	getSuggestions(query: string): TFolder[] {
		const lower = query.toLowerCase();
		return this.app.vault
			.getAllLoadedFiles()
			.filter((f): f is TFolder => f instanceof TFolder && !f.isRoot() && f.path.toLowerCase().includes(lower))
			.slice(0, 50);
	}

	renderSuggestion(folder: TFolder, el: HTMLElement): void {
		el.setText(folder.path);
	}

	selectSuggestion(folder: TFolder): void {
		this.input.value = folder.path;
		this.onPick(folder.path);
		this.close();
	}
}

export class SettingsTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: CrossPointNotesSync,
	) {
		super(app, plugin);
	}

	display(): void {
		const s = t();
		const settings = this.plugin.data.settings;
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName(s.settingVaultFolder)
			.setDesc(s.settingVaultFolderDesc)
			.addText((text) => {
				text.setPlaceholder("Notes/CrossPoint").setValue(settings.vaultFolder);
				const save = async (value: string) => {
					settings.vaultFolder = value;
					await this.plugin.saveData(this.plugin.data);
				};
				text.onChange(save);
				new FolderSuggest(this.app, text.inputEl, (path) => void save(path));
			});

		new Setting(containerEl)
			.setName(s.settingDeviceFolder)
			.setDesc(s.settingDeviceFolderDesc)
			.addText((text) =>
				text
					.setPlaceholder("/Ecriture")
					.setValue(settings.deviceFolder)
					.onChange(async (value) => {
						settings.deviceFolder = value;
						await this.plugin.saveData(this.plugin.data);
					}),
			);

		new Setting(containerEl)
			.setName(s.settingAddress)
			.setDesc(s.settingAddressDesc)
			.addText((text) =>
				text
					.setPlaceholder(NETWORK_ADDRESS)
					.setValue(settings.deviceAddress)
					.onChange(async (value) => {
						settings.deviceAddress = value;
						await this.plugin.saveData(this.plugin.data);
					}),
			)
			.addButton((button) =>
				button.setButtonText(s.settingNetworkButton).onClick(async () => {
					settings.deviceAddress = NETWORK_ADDRESS;
					await this.plugin.saveData(this.plugin.data);
					this.display();
				}),
			)
			.addButton((button) =>
				button.setButtonText(s.settingHotspotButton).onClick(async () => {
					settings.deviceAddress = HOTSPOT_ADDRESS;
					await this.plugin.saveData(this.plugin.data);
					this.display();
				}),
			);

		new Setting(containerEl).setName(s.settingResetHeading).setHeading();
		new Setting(containerEl).setDesc(s.settingResetDesc).addButton((button) =>
			button
				.setButtonText(s.settingResetButton)
				.onClick(async () => {
					this.plugin.data.history = {};
					await this.plugin.saveData(this.plugin.data);
					new Notice(s.noticeHistoryCleared);
				}),
		);
	}
}
