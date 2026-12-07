import { clampTier, TOP_TIER } from '#lib/music/intervalTiers.ts';

/**
 * Where a student stands on the interval tiers of one sight-reading level. A tier opens once
 * the student has {@link TIER_PASSES} passing runs on the highest tier open so far, so wider
 * intervals come with skill, not just with time spent. Pure: the progress store keeps it.
 */

export interface TierRecord {
	/** The highest tier open, from 0 (steps and thirds). */
	open: number;
	/** Passing runs on that tier since it opened. */
	passes: number;
}

export const TIER_PASSES = 3;

export const firstTier = (): TierRecord => ({ open: 0, passes: 0 });

/**
 * Folds one run into the record. Only a passing run on the highest open tier counts: easier
 * tiers stay open for practice but don't move the student on.
 */
export function recordTierRun(
	record: TierRecord,
	played: number,
	passed: boolean
): { record: TierRecord; opened: number | null } {
	if (!passed || played !== record.open || record.open >= TOP_TIER) return { record, opened: null };
	const passes = record.passes + 1;
	if (passes < TIER_PASSES) return { record: { ...record, passes }, opened: null };
	const open = record.open + 1;
	return { record: { open, passes: 0 }, opened: open };
}

/** The tier to read: the one chosen, if it is open, else the highest open. */
export const tierToPlay = (open: number, chosen: number | undefined): number =>
	clampTier(chosen === undefined ? open : Math.min(chosen, open));
