export const en = {
	commandToDevice: "Copy to CrossPoint",
	commandFromDevice: "Fetch from CrossPoint",
	ribbonTooltip: "CrossPoint notes sync",

	settingVaultFolder: "Vault folder",
	settingVaultFolderDesc: "Folder of this vault to sync with the device.",
	settingDeviceFolder: "Device folder",
	settingDeviceFolderDesc: "Folder on the device's SD card, for example /Ecriture.",
	settingAddress: "Device address",
	settingAddressDesc:
		"Address shown on the device in file transfer mode. Use crosspoint.local when both are on the same Wi-Fi.",
	settingNetworkButton: "Same Wi-Fi",
	settingHotspotButton: "Device hotspot",
	settingResetHeading: "Sync history",
	settingResetDesc:
		"The plugin remembers each file's content after an exchange to detect changes. Clearing it makes the next exchange compare every file again.",
	settingResetButton: "Clear history",
	noticeHistoryCleared: "Sync history cleared.",

	noticeNotConfigured: "Set the vault folder and the device folder in the plugin settings first.",
	noticeBusy: "An exchange is already running.",
	noticeReading: "Reading files…",
	noticeWriting: "Writing files…",
	noticeUnreachable:
		"Cannot reach the device at {address}. Start file transfer mode on the device, and check that this device is on the same network.",
	noticeVaultFolderMissing: "Vault folder not found: {folder}",
	noticeDeviceFolderMissing: "Device folder not found: {folder}",
	noticeHttpError: "The device answered with an error: {error}",
	noticeCancelled: "Exchange cancelled. Nothing was written.",
	noticeNothing: "Already up to date.",

	reportSent: "{count} sent",
	reportReceived: "{count} received",
	reportUnchanged: "{count} unchanged",
	reportResolved: "{count} conflicts resolved",
	reportOrphans: "{count} only on one side (deleted or renamed): {files}",
	reportPendingOnDevice: "{count} newer on the device, use Fetch: {files}",
	reportPendingInVault: "{count} newer in the vault, use Copy: {files}",
	reportFailed: "{count} failed: {files}",
	reportMore: "and {count} more",

	conflictTitle: "Conflicts",
	conflictDesc: "These files changed on both sides. Choose the version to keep for each one.",
	conflictKeepVault: "Keep vault version",
	conflictKeepDevice: "Keep device version",
	conflictKeepBoth: "Keep both",
	conflictBothHint: "Keep both saves the device version next to the note as \"name (crosspoint)\".",
	conflictApply: "Apply",
	conflictCancel: "Cancel",
	conflictPreviewVault: "Vault",
	conflictPreviewDevice: "Device",
};

export type Strings = typeof en;
