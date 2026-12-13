import { format, Strings } from "./i18n/strings";
import { Direction } from "./sync/plan";
import { SyncReport } from "./sync/run";

const LISTED_FILES = 3;

function fileList(s: Strings, files: string[]): string {
	const shown = files.slice(0, LISTED_FILES).join(", ");
	const rest = files.length - LISTED_FILES;
	return rest > 0 ? `${shown} ${format(s.reportMore, { count: rest })}` : shown;
}

/** One line per non-empty category, for the end-of-run notice. */
export function formatReport(s: Strings, direction: Direction, report: SyncReport): string {
	const lines: string[] = [];
	const add = (count: number, template: string, files?: string[]) => {
		if (count === 0) return;
		lines.push(format(template, { count, files: files ? fileList(s, files) : "" }));
	};
	add(report.sent.length, direction === "toDevice" ? s.reportSent : s.reportReceived);
	add(report.resolved.length, s.reportResolved);
	add(report.unchanged, s.reportUnchanged);
	add(report.pending.length, direction === "toDevice" ? s.reportPendingOnDevice : s.reportPendingInVault, report.pending);
	add(report.orphans.length, s.reportOrphans, report.orphans);
	add(
		report.failed.length,
		s.reportFailed,
		report.failed.map((f) => `${f.path} (${f.error})`),
	);
	if (report.sent.length === 0 && report.resolved.length === 0 && report.failed.length === 0) {
		lines.unshift(s.noticeNothing);
	}
	return lines.join("\n");
}
