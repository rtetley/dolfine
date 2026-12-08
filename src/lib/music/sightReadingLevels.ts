import { clampTier, INTERVAL_TIERS, isTiered, type LeapWeights } from './intervalTiers';
import type { Level } from './levels';
import type { Clef, RangeKind } from './melody';
import { letterAt, letterIndex, type Letter } from './pitch';
import {
	METER_12_8,
	METER_2_4,
	METER_3_4,
	METER_4_4,
	METER_5_8,
	METER_6_8,
	METER_7_8,
	type Meter,
	type RhythmFeature,
	type UniformValue
} from './rhythm';

/**
 * Sight-reading levels. First a tutorial in three levels that reads the notes themselves: the
 * landmarks (1), the notes a step from them (2), then a third from them, which reaches every note
 * (3). Then one rhythmic value at a time, every note the same length, at 60, 80 and then 100
 * beats a minute, with wider intervals tier by tier (4–7, see `intervalTiers.ts`); the other rhythms, one figure at a time (8); and everything together (9–10).
 */

export const SIGHT_READING_DRILLS_IN_ORDER = [
	'anchors',
	'landmarks',
	'stepsAbove',
	'stepsBelow',
	'neighbours',
	'thirdsAbove',
	'thirdsBelow',
	'allNotes',
	'at60',
	'at80',
	'at100',
	'dotted',
	'syncopation',
	'compound',
	'review',
	'together'
] as const;

export type SightReadingDrill = (typeof SIGHT_READING_DRILLS_IN_ORDER)[number];

/**
 * Which staff positions a drill reads, around the landmarks: the clef's note and middle C only,
 * every landmark, then with the notes a step or a third above, below, or both. Without one, any
 * note in the range.
 */
export type PitchSet =
	| 'anchors'
	| 'landmarks'
	| 'stepsAbove'
	| 'stepsBelow'
	| 'neighbours'
	| 'thirdsAbove'
	| 'thirdsBelow'
	| 'near';

export interface SightReadingLevel {
	maxFifths: number;
	meters: Meter[];
	bars: number;
	features: RhythmFeature[];
	maxLeap: number;
	accidentalRate: number;
	range: RangeKind;
	tempo: number;
	toleranceMs: number;
	referenceNotes: boolean;
	previewSeconds: number;
	pitches?: PitchSet;
	/** Only these moves, in scale steps: 3 a fourth, 4 a fifth, 5 a sixth, 7 an octave. */
	moves?: number[];
	uniform?: UniformValue;
	/** How often each move comes up (the interval tier of the one-value levels). */
	leaps?: LeapWeights;
}

/** The landmarks: the C and G of the treble clef, the C and F of the bass clef. */
export const LANDMARKS: Record<Clef, readonly string[]> = {
	treble: ['C4', 'G4', 'C5', 'G5'],
	bass: ['F2', 'C3', 'F3', 'C4']
};

/** The first two landmarks met: the clef's own note and middle C. */
const ANCHORS: Record<Clef, readonly string[]> = {
	treble: ['C4', 'G4'],
	bass: ['F3', 'C4']
};

const STEPS: Record<PitchSet, readonly number[]> = {
	anchors: [0],
	landmarks: [0],
	stepsAbove: [0, 1],
	stepsBelow: [0, -1],
	neighbours: [0, 1, -1],
	thirdsAbove: [0, 2],
	thirdsBelow: [0, -2],
	near: [0, 1, -1, 2, -2]
};

const diatonic = (position: string): number =>
	Number(position.slice(1)) * 7 + letterIndex(position[0] as Letter);

const position = (step: number): string => `${letterAt(step)}${Math.floor(step / 7)}`;

/** The staff positions a pitch set allows on a clef, as letter and octave ("C4"). */
export const pitchPool = (clef: Clef, set: PitchSet): string[] => [
	...new Set(
		(set === 'anchors' ? ANCHORS : LANDMARKS)[clef].flatMap((landmark) =>
			STEPS[set].map((step) => position(diatonic(landmark) + step))
		)
	)
];

const SIMPLE = [METER_4_4, METER_3_4, METER_2_4];
const BASIC = ['quarters', 'halves'] as const satisfies RhythmFeature[];
const WITH_EIGHTHS = [...BASIC, 'eighths', 'rests'] as const satisfies RhythmFeature[];
const WITH_TRIPLETS = [...WITH_EIGHTHS, 'triplets'] as const satisfies RhythmFeature[];
const WITH_SIXTEENTHS = [...WITH_TRIPLETS, 'sixteenths'] as const satisfies RhythmFeature[];
const WITH_SIXTEENTH_TRIPLETS = [
	...WITH_SIXTEENTHS,
	'sixteenthTriplets'
] as const satisfies RhythmFeature[];
const FREE = [
	...WITH_SIXTEENTH_TRIPLETS,
	'dotted',
	'ties',
	'syncopation'
] as const satisfies RhythmFeature[];

const content = (
	settings: Partial<SightReadingLevel> & Pick<SightReadingLevel, 'tempo' | 'toleranceMs'>
): SightReadingLevel => ({
	maxFifths: 0,
	meters: [METER_4_4],
	bars: 8,
	features: [...BASIC],
	maxLeap: 2,
	accidentalRate: 0,
	range: 'ledger',
	referenceNotes: false,
	previewSeconds: 30,
	...settings
});

/** A tutorial drill: slow, long notes, the landmarks shown in the score. */
const tutorial = (
	pitches: PitchSet,
	settings: Partial<SightReadingLevel> = {}
): SightReadingLevel =>
	content({ pitches, tempo: 60, toleranceMs: 156, referenceNotes: true, ...settings });

export const TEMPO_STEPS = [60, 80, 100] as const;

/**
 * One note value at 60, 80 and 100 beats a minute. The timing window is the level's, but never
 * more than 45% of the gap between two notes, so that a note is never on time for its neighbour.
 */
function atTempi(
	uniform: UniformValue,
	notesPerBeat: number,
	toleranceMs: number,
	settings: Partial<SightReadingLevel>
): Partial<Record<SightReadingDrill, SightReadingLevel>> {
	const [at60, at80, at100] = TEMPO_STEPS.map((tempo) =>
		content({
			uniform,
			tempo,
			toleranceMs: Math.min(toleranceMs, Math.round((0.45 * 60000) / tempo / notesPerBeat)),
			meters: SIMPLE,
			...settings
		})
	);
	return { at60, at80, at100 };
}

/** The content of each drill, by level. A level's first drill is where it opens. */
export const SIGHT_READING_DRILLS: Record<
	Level,
	Partial<Record<SightReadingDrill, SightReadingLevel>>
> = {
	1: {
		anchors: tutorial('anchors', { toleranceMs: 160 }),
		landmarks: tutorial('landmarks', { toleranceMs: 160, meters: [METER_4_4, METER_3_4] })
	},
	2: {
		stepsAbove: tutorial('stepsAbove', { meters: [METER_4_4, METER_3_4] }),
		stepsBelow: tutorial('stepsBelow', { meters: [METER_4_4, METER_3_4] }),
		neighbours: tutorial('neighbours', { meters: SIMPLE, features: [...BASIC, 'rests'] })
	},
	3: {
		thirdsAbove: tutorial('thirdsAbove', { meters: [METER_4_4, METER_3_4], toleranceMs: 152 }),
		thirdsBelow: tutorial('thirdsBelow', { meters: [METER_4_4, METER_3_4], toleranceMs: 152 }),
		allNotes: tutorial('near', {
			meters: SIMPLE,
			features: [...BASIC, 'rests'],
			tempo: 63,
			toleranceMs: 152
		})
	},
	4: atTempi('eighths', 2, 136, { maxFifths: 1 }),
	5: atTempi('triplets', 3, 124, { maxFifths: 1 }),
	6: atTempi('sixteenths', 4, 112, { maxFifths: 2, meters: [METER_4_4, METER_2_4] }),
	7: atTempi('sixteenthTriplets', 6, 100, { maxFifths: 2, meters: [METER_2_4, METER_4_4] }),
	8: {
		dotted: content({
			maxLeap: 4,
			maxFifths: 3,
			meters: SIMPLE,
			features: [...WITH_EIGHTHS, 'dotted', 'sixteenths'],
			tempo: 66,
			toleranceMs: 92
		}),
		syncopation: content({
			maxLeap: 4,
			maxFifths: 3,
			meters: SIMPLE,
			features: [...WITH_EIGHTHS, 'syncopation', 'ties'],
			tempo: 66,
			toleranceMs: 92
		}),
		compound: content({
			maxLeap: 4,
			maxFifths: 3,
			meters: [METER_6_8, METER_12_8],
			features: [...WITH_EIGHTHS, 'dotted', 'sixteenths'],
			tempo: 60,
			toleranceMs: 92
		}),
		review: content({
			maxLeap: 5,
			maxFifths: 3,
			meters: [...SIMPLE, METER_6_8],
			features: [...WITH_EIGHTHS, 'dotted', 'sixteenths', 'syncopation', 'ties'],
			tempo: 66,
			toleranceMs: 90,
			accidentalRate: 0.03
		})
	},
	9: {
		together: content({
			maxLeap: 7,
			maxFifths: 4,
			meters: [...SIMPLE, METER_6_8],
			bars: 12,
			features: [...FREE],
			tempo: 72,
			toleranceMs: 88,
			accidentalRate: 0.05
		})
	},
	10: {
		together: content({
			maxLeap: 7,
			maxFifths: 6,
			meters: [...SIMPLE, METER_6_8, METER_12_8, METER_5_8, METER_7_8],
			bars: 16,
			features: [...FREE],
			range: 'full',
			tempo: 80,
			toleranceMs: 80,
			accidentalRate: 0.1
		})
	}
};

export const drillsAt = (level: Level): SightReadingDrill[] =>
	Object.keys(SIGHT_READING_DRILLS[level]).filter((drill): drill is SightReadingDrill =>
		isSightReadingDrill(drill)
	);

const DRILL_IDS: ReadonlySet<unknown> = new Set(SIGHT_READING_DRILLS_IN_ORDER);

export const isSightReadingDrill = (value: unknown): value is SightReadingDrill =>
	DRILL_IDS.has(value);

/**
 * A drill's content, or the level's first drill if this level doesn't have that one. On the
 * one-value levels, the interval tier sets which moves come up and how often.
 */
export function readingContent(
	level: Level,
	drill: SightReadingDrill,
	tier = 0
): SightReadingLevel {
	const drills = SIGHT_READING_DRILLS[level];
	const content = drills[drill] ?? drills[drillsAt(level)[0]];
	if (!content) throw new Error(`Sight-reading level ${level} has no drills`);
	if (!isTiered(level)) return content;
	const chosen: { maxLeap: number; leaps: LeapWeights; range?: RangeKind } =
		INTERVAL_TIERS[clampTier(tier)];
	const { maxLeap, leaps, range = content.range } = chosen;
	return { ...content, maxLeap, leaps, range };
}
