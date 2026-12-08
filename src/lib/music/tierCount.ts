/**
 * How many interval tiers there are, apart from the tiers themselves (`intervalTiers.ts`), so
 * that reading saved progress doesn't load the whole tier table.
 */
export const TOP_TIER = 3;

/** A tier index kept within the tiers that exist. */
export const clampTier = (tier: number): number =>
	Math.min(TOP_TIER, Math.max(0, Number.isInteger(tier) ? tier : 0));
