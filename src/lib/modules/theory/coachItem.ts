import { type ChordRef, chordSuffix } from '#lib/music/chords.ts';
import { PROGRESSION_LABELS } from '#lib/music/progressions.ts';
import { type ModeLanguage, modeLabel } from '#lib/music/scales.ts';
import type { TheoryQuestion } from './questions';

/** What a theory question was about, as the tutor names it when it keeps being missed. */
export function theoryItem(question: TheoryQuestion, language: ModeLanguage): string {
	switch (question.kind) {
		case 'name-mode':
		case 'write-mode':
			return modeLabel(question.mode, language);
		case 'mode-in-context': {
			const chord = question.progression.chords[question.index] as ChordRef;
			return modeLabel(chord.mode, language);
		}
		case 'name-chord':
		case 'build-chord':
		case 'voice-chord':
			// The chord's quality, whatever its root: misses on ø7 in any key add up.
			return chordSuffix(question.chord);
		case 'voice-leading':
			return PROGRESSION_LABELS[question.progression.kind];
	}
}
