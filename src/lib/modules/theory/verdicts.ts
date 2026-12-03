import { m } from '#lib/i18n.ts';
import { type ModeId, type ModeLanguage, modeLabel } from '#lib/music/scales.ts';

/** What a named mode answer earns; the choice grid shows it by colour instead. */
export const modeVerdict = (
	value: ModeId | null,
	correct: ModeId,
	language: ModeLanguage
): string =>
	value === correct ? m.feedback_right() : m.mode_answer({ mode: modeLabel(correct, language) });
