import { describe, expect, it } from 'vitest';
import { INTERVAL_TIERS, isTiered, TOP_TIER } from '#lib/music/intervalTiers.ts';
import { LEVELS } from '#lib/music/levels.ts';
import { drillsAt, readingContent } from '#lib/music/sightReadingLevels.ts';
import { createExercise } from '#lib/modules/sight-reading/exercise.ts';
import { SIGHT_READING_DEFAULTS } from '#lib/modules/sight-reading/prefs.ts';
import { emptyProgress, trackOf } from './ladder';
import { recordAnswer, recordTier } from './record';
import { readProgress } from './stored';
import { firstTier, recordTierRun, TIER_PASSES, tierToPlay } from './tiers';

/** Every move between two notes of a run, in scale steps (letters apart; keys of one sharp or flat at most). */
function moves(level: 4 | 5 | 6 | 7, tier: number, seeds = 30): Set<number> {
	const found = new Set<number>();
	for (let seed = 1; seed <= seeds; seed++) {
		const prefs = { ...SIGHT_READING_DEFAULTS, level, exercise: 'at60' as const };
		const { expected } = createExercise(prefs, seed, tier);
		const steps = expected.map(({ midi, letter }) => {
			const octave = Math.floor(midi / 12);
			const index = 'CDEFGAB'.indexOf(letter);
			return octave * 7 + index;
		});
		// The last note settles on the nearest tonic, whatever the tier.
		for (let i = 1; i < steps.length - 1; i++) found.add(Math.abs(steps[i] - steps[i - 1]));
	}
	return found;
}

describe('interval tiers', () => {
	it('are counted where the saved progress reads them', () => {
		expect(TOP_TIER).toBe(INTERVAL_TIERS.length - 1);
	});

	it('apply on the one-value levels only', () => {
		expect(LEVELS.filter(isTiered)).toEqual([4, 5, 6, 7]);
		for (const level of LEVELS.filter((level) => !isTiered(level)))
			for (const drill of drillsAt(level))
				expect(readingContent(level, drill, TOP_TIER)).toBe(readingContent(level, drill));
	});

	it('widen the moves tier by tier, on every one-value level', () => {
		for (const level of [4, 5, 6, 7] as const) {
			INTERVAL_TIERS.forEach(({ maxLeap }, tier) => {
				const found = moves(level, tier);
				expect(Math.max(...found), `level ${level} tier ${tier}`).toBeLessThanOrEqual(maxLeap);
			});
			// The octave tier gets past the fifth, the top one past the octave; the first never
			// goes beyond a third.
			expect(Math.max(...moves(level, 2))).toBeGreaterThanOrEqual(5);
			expect(Math.max(...moves(level, TOP_TIER))).toBeGreaterThan(7);
			expect(Math.max(...moves(level, 0))).toBeLessThanOrEqual(2);
		}
	});

	it('open after enough passing runs on the highest tier', () => {
		let record = firstTier();
		for (let run = 1; run < TIER_PASSES; run++) {
			const next = recordTierRun(record, 0, true);
			expect(next.opened).toBeNull();
			record = next.record;
		}
		const opened = recordTierRun(record, 0, true);
		expect(opened).toEqual({ record: { open: 1, passes: 0 }, opened: 1 });
	});

	it('count neither a failed run nor a run on an easier tier', () => {
		const record = { open: 1, passes: 2 };
		expect(recordTierRun(record, 1, false).record).toBe(record);
		expect(recordTierRun(record, 0, true).record).toBe(record);
		expect(recordTierRun({ open: TOP_TIER, passes: 0 }, TOP_TIER, true).opened).toBeNull();
	});

	it('read the tier chosen, but never one still closed', () => {
		expect(tierToPlay(1, undefined)).toBe(1);
		expect(tierToPlay(2, 0)).toBe(0);
		expect(tierToPlay(0, 2)).toBe(0);
		expect(tierToPlay(5, 9)).toBe(TOP_TIER);
	});

	it('are kept in the progress, through answers and a reload', () => {
		let state = emptyProgress();
		for (let run = 0; run < TIER_PASSES; run++) state = recordTier(state, 5, 0, true).state;
		state = recordAnswer(state, {
			track: 'sight-reading',
			level: 5,
			exercise: 'at60',
			correct: true,
			today: '2026-12-07'
		}).state;
		expect(trackOf(state, 'sight-reading').tiers?.[5]).toEqual({ open: 1, passes: 0 });
		expect(readProgress(JSON.parse(JSON.stringify(state)))).toEqual(state);
	});

	it('read back from a damaged save within the tiers that exist', () => {
		const state = readProgress({
			tracks: { 'sight-reading': { unlocked: 5, tiers: { 4: { open: 9, passes: -1 }, 11: {} } } }
		});
		expect(trackOf(state, 'sight-reading').tiers).toEqual({ 4: { open: TOP_TIER, passes: 0 } });
	});
});
