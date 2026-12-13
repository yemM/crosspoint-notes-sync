import { App, Notice, PluginSettingTab, SettingDefinitionItem } from "obsidian";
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

function isSettingKey(key: string): key is keyof Settings {
	return key in DEFAULT_DATA.settings;
}

export class SettingsTab extends PluginSettingTab {
	constructor(
		app: App,
		private readonly plugin: CrossPointNotesSync,
	) {
		super(app, plugin);
	}

	// Settings live in plugin.data.settings, next to the sync history.
	getControlValue(key: string): unknown {
		return isSettingKey(key) ? this.plugin.data.settings[key] : undefined;
	}

	async setControlValue(key: string, value: unknown): Promise<void> {
		if (!isSettingKey(key) || typeof value !== "string") return;
		this.plugin.data.settings[key] = value;
		await this.plugin.saveData(this.plugin.data);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		const s = t();
		const settings = this.plugin.data.settings;
		return [
			{
				name: s.settingVaultFolder,
				desc: s.settingVaultFolderDesc,
				control: { type: "folder", key: "vaultFolder", placeholder: "Notes/CrossPoint" },
			},
			{
				name: s.settingDeviceFolder,
				desc: s.settingDeviceFolderDesc,
				control: { type: "text", key: "deviceFolder", placeholder: "/Ecriture" },
			},
			{
				name: s.settingAddress,
				desc: s.settingAddressDesc,
				render: (setting) => {
					let input: HTMLInputElement | undefined;
					const set = async (address: string) => {
						await this.setControlValue("deviceAddress", address);
						if (input) input.value = address;
					};
					setting
						.addText((text) => {
							input = text.inputEl;
							text
								.setPlaceholder(NETWORK_ADDRESS)
								.setValue(settings.deviceAddress)
								.onChange((value) => this.setControlValue("deviceAddress", value));
						})
						.addButton((button) =>
							button.setButtonText(s.settingNetworkButton).onClick(() => set(NETWORK_ADDRESS)),
						)
						.addButton((button) =>
							button.setButtonText(s.settingHotspotButton).onClick(() => set(HOTSPOT_ADDRESS)),
						);
				},
			},
			{
				type: "group",
				heading: s.settingResetHeading,
				items: [
					{
						name: s.settingResetButton,
						desc: s.settingResetDesc,
						render: (setting) => {
							setting.addButton((button) =>
								button
									.setButtonText(s.settingResetButton)
									.setDestructive()
									.onClick(async () => {
										this.plugin.data.history = {};
										await this.plugin.saveData(this.plugin.data);
										new Notice(s.noticeHistoryCleared);
									}),
							);
						},
					},
				],
			},
		];
	}
}
