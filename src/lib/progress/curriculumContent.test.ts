import { describe, expect, it } from 'vitest';
import { earChordsForLevel } from '#lib/music/earChords.ts';
import {
	earScaleLevel,
	hasTensions,
	LEVELS,
	type Level,
	TENSIONS_FROM,
	THEORY_LEVELS
} from '#lib/music/levels.ts';
import type { ParentScale } from '#lib/music/scales.ts';
import { type Curriculum, EAR_CURRICULUM, THEORY_CURRICULUM } from './curriculum';

const NAMED_TENSION = /♯11|♭13|♭9|♯9|11|13|alt/;
const MELODIC_MINOR_CHORD = /-Δ7|♯5/;

const LESSON_OF: Partial<Record<ParentScale, string>> = {
	melodicMinor: 'melodic-minor',
	harmonicMinor: 'harmonic-minor'
};

/** The level whose lesson introduces a parent scale. */
const introducedAt = <E extends string>(curriculum: Curriculum<E>, parent: ParentScale): Level => {
	const lesson = LESSON_OF[parent];
	if (!lesson) return 1;
	const level = LEVELS.find((l) => curriculum[l].lesson === lesson);
	if (!level) throw new Error(`No lesson for ${parent}`);
	return level;
};

const drillsOf = <E extends string>(curriculum: Curriculum<E>) =>
	LEVELS.flatMap((level) => curriculum[level].drills.map((drill) => ({ level, ...drill })));

describe.each([
	['theory', THEORY_CURRICULUM, (d: Level) => THEORY_LEVELS[d].parents],
	['ear', EAR_CURRICULUM, (d: Level) => earScaleLevel(d).parents]
] as const)('the %s curriculum', (_, curriculum, parentsAt) => {
	it.each(drillsOf(curriculum as Curriculum<string>))(
		'level $level · $exercise uses no scale before its lesson',
		({ level, difficulty }) => {
			for (const parent of parentsAt(difficulty)) {
				expect(level).toBeGreaterThanOrEqual(introducedAt(curriculum, parent));
			}
		}
	);

	it.each(drillsOf(curriculum as Curriculum<string>).filter((d) => d.level < TENSIONS_FROM))(
		'level $level · $exercise names no tension before Level 7',
		({ difficulty }) => {
			expect(hasTensions(difficulty)).toBe(false);
		}
	);
});

describe('the ear chord ladder', () => {
	const melodicFrom = introducedAt(EAR_CURRICULUM, 'melodicMinor');

	it.each(drillsOf(EAR_CURRICULUM).filter((d) => d.level < TENSIONS_FROM))(
		'level $level · $exercise plays chords the lessons have introduced',
		({ level, difficulty }) => {
			for (const { symbol } of earChordsForLevel(difficulty)) {
				expect(symbol).not.toMatch(NAMED_TENSION);
				if (level < melodicFrom) expect(symbol).not.toMatch(MELODIC_MINOR_CHORD);
			}
		}
	);
});
