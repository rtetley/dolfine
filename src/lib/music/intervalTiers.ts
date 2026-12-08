import type { Level } from './levels';
import type { RangeKind } from './melody';
import { clampTier, TOP_TIER } from './tierCount';

/**
 * The interval tiers of the one-value levels (eighths, triplets, sixteenths, sixteenth-note
 * triplets): a ladder inside the level. The student starts on steps and thirds; each tier adds
 * wider moves and gives them room in the mix, so they come up often enough to be learnt.
 *
 * A move is in scale steps: 1 a second, 2 a third, 3 a fourth, 4 a fifth, 5 a sixth, 6 a seventh,
 * 7 an octave, 9 a tenth, 11 a twelfth. The widest tier reads over the full range, to leave room
 * for leaps past the octave.
 */

export type LeapWeights = readonly (readonly [move: number, weight: number])[];

const both = (weights: LeapWeights): LeapWeights => [
	...weights.flatMap(([move, weight]) =>
		move === 0 ? [[0, weight] as const] : [[move, weight] as const, [-move, weight] as const]
	)
];

export const INTERVAL_TIERS = [
	{
		id: 'close',
		maxLeap: 2,
		leaps: both([
			[0, 1],
			[1, 6],
			[2, 3]
		])
	},
	{
		id: 'fifths',
		maxLeap: 4,
		leaps: both([
			[0, 1],
			[1, 4],
			[2, 3],
			[3, 2],
			[4, 2]
		])
	},
	{
		id: 'octaves',
		maxLeap: 7,
		leaps: both([
			[0, 1],
			[1, 3],
			[2, 3],
			[3, 2],
			[4, 2],
			[5, 2],
			[6, 1],
			[7, 2]
		])
	},
	{
		id: 'wide',
		maxLeap: 11,
		range: 'full',
		leaps: both([
			[0, 1],
			[1, 3],
			[2, 2],
			[3, 2],
			[4, 2],
			[5, 2],
			[6, 1],
			[7, 2],
			[9, 2],
			[11, 1]
		])
	}
] as const satisfies readonly {
	id: string;
	maxLeap: number;
	range?: RangeKind;
	leaps: LeapWeights;
}[];

/** `TOP_TIER` lives in `tierCount.ts`, kept light for the saved progress; a test keeps it in step. */
export { clampTier, TOP_TIER };

/** The levels that read one value at a time, where the tiers apply. */
export const TIERED_LEVELS: readonly Level[] = [4, 5, 6, 7];

export const isTiered = (level: Level): boolean => TIERED_LEVELS.includes(level);
