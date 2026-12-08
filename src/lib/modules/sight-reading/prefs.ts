import { m } from '#lib/i18n.ts';
import type { Level } from '#lib/music/levels.ts';
import type { SightReadingDrill } from '#lib/music/sightReadingLevels.ts';

export type StaffChoice = 'treble' | 'bass' | 'grand';
export type ReadingMode = 'performance' | 'practice';
export type MetronomeChoice = 'on' | 'off' | 'random-mute';
export type KeyModeChoice = 'major' | 'minor' | 'either';
/** `voice`: the student says the note names aloud and the microphone checks name and timing. */
export type AnswerInput = 'midi' | 'voice';

/**
 * The sight-reading menus, one screen at a time as in a game: the clef first, then what to do on
 * it (the graded ladder, chill mode, the options), then the levels.
 */
export type MenuScreen = 'clef' | 'home' | 'ladder' | 'chill' | 'options';

export interface SightReadingPrefs extends Record<string, unknown> {
	level: Level;
	/** The level's drill: a tutorial step, a tempo, or a rhythm figure. */
	exercise: SightReadingDrill;
	staff: StaffChoice;
	mode: ReadingMode;
	input: AnswerInput;
	metronome: MetronomeChoice;
	cursor: boolean;
	referenceNotes: boolean;
	keyMode: KeyModeChoice;
	keyFifths: string;
	meter: string;
	tempo: number;
	bars: number;
	previewSeconds: number;
	/** The interval tier chosen on each one-value level, by level; the highest open if unset. */
	tiers: Record<string, number>;
}

export const SIGHT_READING_DEFAULTS: SightReadingPrefs = {
	level: 1,
	exercise: 'anchors',
	staff: 'treble',
	mode: 'performance',
	input: 'midi',
	metronome: 'on',
	cursor: true,
	referenceNotes: true,
	keyMode: 'major',
	keyFifths: 'level',
	meter: 'level',
	tempo: 0,
	bars: 0,
	previewSeconds: 30,
	tiers: {}
};

/** A piece is two, three or four lines of four bars; 0 takes the level's. */
export const BAR_CHOICES: readonly number[] = [8, 12, 16];

export const METER_OPTIONS = ['level', '2/4', '3/4', '4/4', '6/8', '12/8', '5/8', '7/8'] as const;

export const STAFF_LABELS: Record<StaffChoice, string> = {
	get treble() {
		return m.staff_treble_short();
	},
	get bass() {
		return m.staff_bass_short();
	},
	get grand() {
		return m.staff_grand_short();
	}
};
