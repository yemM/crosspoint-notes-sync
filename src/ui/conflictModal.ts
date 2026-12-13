import { App, Modal, Setting } from "obsidian";
import { t } from "../i18n";
import { Conflict, Resolution } from "../sync/run";

const PREVIEW_CHARS = 600;

/** Lists every conflict with a choice per file. Resolves null on cancel. */
export class ConflictModal extends Modal {
	private readonly choices = new Map<string, Resolution>();
	private settle: ((value: Map<string, Resolution> | null) => void) | undefined;

	constructor(
		app: App,
		private readonly conflicts: Conflict[],
	) {
		super(app);
		// "Keep both" loses nothing, so it is the default.
		for (const conflict of conflicts) this.choices.set(conflict.path, "both");
	}

	/** Opens the modal and waits for Apply or Cancel. */
	choose(): Promise<Map<string, Resolution> | null> {
		return new Promise((resolve) => {
			this.settle = resolve;
			this.open();
		});
	}

	onOpen(): void {
		const s = t();
		const { contentEl } = this;
		this.setTitle(s.conflictTitle);
		contentEl.createEl("p", { text: s.conflictDesc });

		for (const conflict of this.conflicts) {
			new Setting(contentEl).setName(conflict.path).addDropdown((dropdown) =>
				dropdown
					.addOption("both", s.conflictKeepBoth)
					.addOption("vault", s.conflictKeepVault)
					.addOption("device", s.conflictKeepDevice)
					.setValue("both")
					.onChange((value) => this.choices.set(conflict.path, value as Resolution)),
			);
			const details = contentEl.createEl("details");
			details.createEl("summary", { text: `${s.conflictPreviewVault} / ${s.conflictPreviewDevice}` });
			const preview = details.createDiv({ cls: "crosspoint-notes-sync-preview" });
			this.renderPreview(preview, s.conflictPreviewVault, conflict.vaultContent);
			this.renderPreview(preview, s.conflictPreviewDevice, conflict.deviceContent);
		}

		contentEl.createEl("p", { text: s.conflictBothHint, cls: "setting-item-description" });

		new Setting(contentEl)
			.addButton((button) => button.setButtonText(s.conflictCancel).onClick(() => this.close()))
			.addButton((button) =>
				button
					.setButtonText(s.conflictApply)
					.setCta()
					.onClick(() => {
						this.finish(new Map(this.choices));
						this.close();
					}),
			);
	}

	private renderPreview(parent: HTMLElement, label: string, content: string): void {
		const column = parent.createDiv();
		column.createEl("strong", { text: label });
		const text = content.length > PREVIEW_CHARS ? `${content.slice(0, PREVIEW_CHARS)}…` : content;
		column.createEl("pre", { text });
	}

	private finish(value: Map<string, Resolution> | null): void {
		this.settle?.(value);
		this.settle = undefined;
	}

	onClose(): void {
		this.contentEl.empty();
		// Closing without Apply (Escape, Cancel, click outside) cancels the run.
		this.finish(null);
	}
}
