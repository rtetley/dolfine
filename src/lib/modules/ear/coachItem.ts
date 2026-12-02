import { PROGRESSION_LABELS } from '#lib/music/progressions.ts';
import { type ModeLanguage, modeLabel } from '#lib/music/scales.ts';
import type { EarQuestion } from './questions';

/** What an ear question was about, as the tutor names it when it keeps being missed. */
export function earItem(question: EarQuestion, language: ModeLanguage): string {
	switch (question.kind) {
		case 'intervals':
			return question.options.find((option) => option.id === question.answer)?.label ?? '';
		case 'chords':
			return question.quality.symbol;
		case 'voicings':
			return question.chordLabel;
		case 'modes':
			return modeLabel(question.mode, language);
		case 'progressions':
			return PROGRESSION_LABELS[question.progression.kind];
	}
}
