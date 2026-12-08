import { m } from '#lib/i18n.ts';
import type { Level } from '#lib/music/levels.ts';
import type { SightReadingDrill } from '#lib/music/sightReadingLevels.ts';

/** The words of the sight-reading ladder, loaded with it rather than with the page. */

export const SIGHT_READING_DRILL_LABELS: Record<SightReadingDrill, string> = {
	get anchors() {
		return m.sight_drill_anchors();
	},
	get landmarks() {
		return m.sight_drill_landmarks();
	},
	get stepsAbove() {
		return m.sight_drill_steps_above();
	},
	get stepsBelow() {
		return m.sight_drill_steps_below();
	},
	get neighbours() {
		return m.sight_drill_neighbours();
	},
	get thirdsAbove() {
		return m.sight_drill_thirds_above();
	},
	get thirdsBelow() {
		return m.sight_drill_thirds_below();
	},
	get allNotes() {
		return m.sight_drill_all_notes();
	},
	get at60() {
		return m.sight_drill_tempo({ tempo: 60 });
	},
	get at80() {
		return m.sight_drill_tempo({ tempo: 80 });
	},
	get at100() {
		return m.sight_drill_tempo({ tempo: 100 });
	},
	get dotted() {
		return m.sight_drill_dotted();
	},
	get syncopation() {
		return m.sight_drill_syncopation();
	},
	get compound() {
		return m.sight_drill_compound();
	},
	get review() {
		return m.sight_drill_review();
	},
	get together() {
		return m.sight_drill_together();
	}
};

const STAGE_ABOUT: Record<Level, () => string> = {
	1: m.sight_stage_about_1,
	2: m.sight_stage_about_2,
	3: m.sight_stage_about_3,
	4: m.sight_stage_about_4,
	5: m.sight_stage_about_5,
	6: m.sight_stage_about_6,
	7: m.sight_stage_about_7,
	8: m.sight_stage_about_8,
	9: m.sight_stage_about_9,
	10: m.sight_stage_about_10
};

/** What each level trains, in a sentence. */
export const stageAbout = (level: Level): string => STAGE_ABOUT[level]();

const DRILL_ABOUT: Record<SightReadingDrill, () => string> = {
	anchors: m.sight_about_anchors,
	landmarks: m.sight_about_landmarks,
	stepsAbove: m.sight_about_steps_above,
	stepsBelow: m.sight_about_steps_below,
	neighbours: m.sight_about_neighbours,
	thirdsAbove: m.sight_about_thirds_above,
	thirdsBelow: m.sight_about_thirds_below,
	allNotes: m.sight_about_all_notes,
	at60: m.sight_about_at60,
	at80: m.sight_about_at80,
	at100: m.sight_about_at100,
	dotted: m.sight_about_dotted,
	syncopation: m.sight_about_syncopation,
	compound: m.sight_about_compound,
	review: m.sight_about_review,
	together: m.sight_about_together
};

/** What to look for in one exercise, read before it starts: the tutorial's steps between runs. */
export const drillAbout = (drill: SightReadingDrill): string => DRILL_ABOUT[drill]();

/** The interval tiers of the one-value levels, by tier, as in `INTERVAL_TIERS`. */
export const TIER_LABELS: readonly (() => string)[] = [
	m.sight_tier_close,
	m.sight_tier_fifths,
	m.sight_tier_octaves,
	m.sight_tier_wide
];
