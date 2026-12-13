import type { Strings } from "./en";

export const fr: Strings = {
	commandToDevice: "Copier vers CrossPoint",
	commandFromDevice: "Récupérer depuis CrossPoint",
	ribbonTooltip: "Synchro des notes CrossPoint",

	settingVaultFolder: "Dossier du coffre",
	settingVaultFolderDesc: "Dossier de ce coffre à synchroniser avec la liseuse.",
	settingDeviceFolder: "Dossier de la liseuse",
	settingDeviceFolderDesc: "Dossier sur la carte SD de la liseuse, par exemple /Ecriture.",
	settingAddress: "Adresse de la liseuse",
	settingAddressDesc:
		"Adresse affichée par la liseuse en mode transfert de fichiers. Utilisez crosspoint.local si les deux sont sur le même Wi-Fi.",
	settingNetworkButton: "Même Wi-Fi",
	settingHotspotButton: "Point d'accès de la liseuse",
	settingResetHeading: "Historique de synchro",
	settingResetDesc:
		"Le plugin mémorise le contenu de chaque fichier après un échange pour repérer les modifications. L'effacer fait comparer tous les fichiers au prochain échange.",
	settingResetButton: "Effacer l'historique",
	noticeHistoryCleared: "Historique de synchro effacé.",

	noticeNotConfigured: "Indiquez d'abord le dossier du coffre et le dossier de la liseuse dans les réglages du plugin.",
	noticeBusy: "Un échange est déjà en cours.",
	noticeReading: "Lecture des fichiers…",
	noticeWriting: "Écriture des fichiers…",
	noticeUnreachable:
		"Liseuse injoignable à l'adresse {address}. Lancez le mode transfert de fichiers sur la liseuse et vérifiez que cet appareil est sur le même réseau.",
	noticeVaultFolderMissing: "Dossier du coffre introuvable : {folder}",
	noticeDeviceFolderMissing: "Dossier de la liseuse introuvable : {folder}",
	noticeHttpError: "La liseuse a répondu par une erreur : {error}",
	noticeCancelled: "Échange annulé. Rien n'a été écrit.",
	noticeNothing: "Déjà à jour.",

	reportSent: "{count} envoyés",
	reportReceived: "{count} reçus",
	reportUnchanged: "{count} inchangés",
	reportResolved: "{count} conflits résolus",
	reportOrphans: "{count} d'un seul côté (supprimés ou renommés) : {files}",
	reportPendingOnDevice: "{count} plus récents sur la liseuse, utilisez Récupérer : {files}",
	reportPendingInVault: "{count} plus récents dans le coffre, utilisez Copier : {files}",
	reportFailed: "{count} en échec : {files}",
	reportMore: "et {count} autres",

	conflictTitle: "Conflits",
	conflictDesc: "Ces fichiers ont changé des deux côtés. Choisissez la version à garder pour chacun.",
	conflictKeepVault: "Garder la version du coffre",
	conflictKeepDevice: "Garder la version de la liseuse",
	conflictKeepBoth: "Garder les deux",
	conflictBothHint: "« Garder les deux » enregistre la version de la liseuse à côté de la note, sous le nom « nom (crosspoint) ».",
	conflictApply: "Appliquer",
	conflictCancel: "Annuler",
	conflictPreviewVault: "Coffre",
	conflictPreviewDevice: "Liseuse",
};
