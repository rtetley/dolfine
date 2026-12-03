import type { Score } from './model';

/** The score's page geometry, shared by the renderer and the room a score keeps before it draws. */
export const PART_HEIGHT = 96;
export const SYSTEM_GAP = 36;
export const TOP_PADDING = 34;
export const SIDE_PADDING = 10;

export function measuresPerLine(width: number, total: number, preferred = 4): number {
	const fit = Math.max(1, Math.floor(width / 190));
	return Math.max(1, Math.min(preferred, fit, total));
}

export interface ScoreLines {
	perLine: number;
	lineCount: number;
	systemHeight: number;
	height: number;
}

/** How a score breaks into lines at a width, and how tall it is drawn. */
export function scoreLines(score: Score, width: number, preferredPerLine?: number): ScoreLines {
	const measureCount = Math.max(0, ...score.parts.map((part) => part.measures.length));
	const perLine = measuresPerLine(
		width - SIDE_PADDING * 2,
		Math.max(measureCount, 1),
		preferredPerLine
	);
	const lineCount = Math.max(1, Math.ceil(measureCount / perLine));
	const systemHeight = score.parts.length * PART_HEIGHT + SYSTEM_GAP;
	return { perLine, lineCount, systemHeight, height: TOP_PADDING + lineCount * systemHeight };
}
