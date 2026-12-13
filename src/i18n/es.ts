import type { Strings } from "./en";

// Latin American Spanish. Obsidian has a single "es" locale.
export const es: Strings = {
	commandToDevice: "Copiar a CrossPoint",
	commandFromDevice: "Traer desde CrossPoint",
	ribbonTooltip: "Sincronización de notas CrossPoint",

	settingVaultFolder: "Carpeta de la bóveda",
	settingVaultFolderDesc: "Carpeta de esta bóveda que se sincroniza con el lector.",
	settingDeviceFolder: "Carpeta del lector",
	settingDeviceFolderDesc: "Carpeta en la tarjeta SD del lector, por ejemplo /Ecriture.",
	settingAddress: "Dirección del lector",
	settingAddressDesc:
		"Dirección que muestra el lector en el modo de transferencia de archivos. Usa crosspoint.local si ambos están en la misma red Wi-Fi.",
	settingNetworkButton: "Misma red Wi-Fi",
	settingHotspotButton: "Punto de acceso del lector",
	settingResetHeading: "Historial de sincronización",
	settingResetDesc:
		"El complemento guarda el contenido de cada archivo después de un intercambio para detectar cambios. Si lo borras, el próximo intercambio compara todos los archivos de nuevo.",
	settingResetButton: "Borrar historial",
	noticeHistoryCleared: "Historial de sincronización borrado.",

	noticeNotConfigured: "Primero indica la carpeta de la bóveda y la carpeta del lector en la configuración del complemento.",
	noticeBusy: "Ya hay un intercambio en curso.",
	noticeReading: "Leyendo archivos…",
	noticeWriting: "Escribiendo archivos…",
	noticeUnreachable:
		"No se puede conectar con el lector en {address}. Activa el modo de transferencia de archivos en el lector y verifica que este dispositivo esté en la misma red.",
	noticeVaultFolderMissing: "No se encontró la carpeta de la bóveda: {folder}",
	noticeDeviceFolderMissing: "No se encontró la carpeta del lector: {folder}",
	noticeHttpError: "El lector respondió con un error: {error}",
	noticeCancelled: "Intercambio cancelado. No se escribió nada.",
	noticeNothing: "Ya está todo al día.",

	reportSent: "{count} enviados",
	reportReceived: "{count} recibidos",
	reportUnchanged: "{count} sin cambios",
	reportResolved: "{count} conflictos resueltos",
	reportOrphans: "{count} solo en un lado (borrados o renombrados): {files}",
	reportPendingOnDevice: "{count} más recientes en el lector, usa Traer: {files}",
	reportPendingInVault: "{count} más recientes en la bóveda, usa Copiar: {files}",
	reportFailed: "{count} con error: {files}",
	reportMore: "y {count} más",

	conflictTitle: "Conflictos",
	conflictDesc: "Estos archivos cambiaron en ambos lados. Elige qué versión conservar en cada uno.",
	conflictKeepVault: "Conservar la versión de la bóveda",
	conflictKeepDevice: "Conservar la versión del lector",
	conflictKeepBoth: "Conservar ambas",
	conflictBothHint: "\"Conservar ambas\" guarda la versión del lector junto a la nota como \"nombre (crosspoint)\".",
	conflictApply: "Aplicar",
	conflictCancel: "Cancelar",
	conflictPreviewVault: "Bóveda",
	conflictPreviewDevice: "Lector",
};
