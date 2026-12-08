import { describe, expect, it } from 'vitest';
import { type Level, LEVELS } from '#lib/music/levels.ts';
import {
	drillsAt,
	LANDMARKS,
	pitchPool,
	readingContent,
	type SightReadingDrill
} from '#lib/music/sightReadingLevels.ts';
import { createExercise, exerciseScore, exerciseSummary, metronomeBeat } from './exercise';
import { SIGHT_READING_DEFAULTS } from './prefs';

describe('sight-reading exercise', () => {
	it('is reproducible from its seed', () => {
		const a = createExercise(SIGHT_READING_DEFAULTS, 99);
		const b = createExercise(SIGHT_READING_DEFAULTS, 99);
		expect(a.expected).toEqual(b.expected);
	});

	it('times notes from the tempo', () => {
		const exercise = createExercise({ ...SIGHT_READING_DEFAULTS, tempo: 60, meter: '4/4' }, 1);
		expect(exercise.durationMs).toBeCloseTo(exercise.bars * 4000);
		exercise.expected.forEach((note) => {
			expect(note.time).toBeGreaterThanOrEqual(0);
			expect(note.time).toBeLessThan(exercise.durationMs);
		});
	});

	it('adds a bass part on the grand staff', () => {
		const exercise = createExercise({ ...SIGHT_READING_DEFAULTS, staff: 'grand' }, 4);
		expect(exercise.parts.map((p) => p.clef)).toEqual(['treble', 'bass']);
		expect(exerciseScore(exercise, { showReferences: false }).parts).toHaveLength(2);
	});

	it('honours a fixed key and meter override', () => {
		const exercise = createExercise({ ...SIGHT_READING_DEFAULTS, keyFifths: '3', meter: '6/8' }, 2);
		expect(exercise.key.fifths).toBe(3);
		expect(exercise.meter).toEqual({ beats: 6, unit: 8 });
	});

	it('clicks eighths in x/8 meters', () => {
		expect(metronomeBeat({ beats: 6, unit: 8 }, 60)).toEqual({ bpm: 120, beatsPerBar: 6 });
	});
});

describe('exerciseSummary', () => {
	const prefs = { ...SIGHT_READING_DEFAULTS, keyFifths: '1', keyMode: 'major' as const };
	const exercise = createExercise(prefs, 3);

	it('names the key with the chosen note names', () => {
		expect(exerciseSummary(exercise, prefs)).toContain('G major');
		expect(exerciseSummary(exercise, prefs, 'solfege')).toContain('Sol major');
	});

	it('describes the mode being run, not the one in the setup', () => {
		expect(exerciseSummary(exercise, prefs)).toMatch(/· Performance$/);
		expect(exerciseSummary(exercise, prefs, 'letters', 'practice')).toMatch(/· Practice$/);
	});
});

describe('sight-reading levels', () => {
	const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8];
	const notesOf = (
		level: Level,
		exercise: SightReadingDrill,
		staff: 'treble' | 'bass' = 'treble',
		seed = 1
	) => {
		const run = createExercise({ ...SIGHT_READING_DEFAULTS, level, exercise, staff }, seed);
		return { run, notes: run.parts[0].measures.flat().filter((note) => note.pitch && !note.rest) };
	};
	const positions = (level: Level, exercise: SightReadingDrill, staff: 'treble' | 'bass') =>
		new Set(
			SEEDS.flatMap((seed) =>
				notesOf(level, exercise, staff, seed).notes.map(
					(note) => `${note.pitch?.letter}${note.pitch?.octave}`
				)
			)
		);

	it('starts the tutorial on the clef’s note and middle C, then every landmark, in C', () => {
		expect([...positions(1, 'anchors', 'treble')].sort()).toEqual(['C4', 'G4']);
		expect([...positions(1, 'anchors', 'bass')].sort()).toEqual(['C4', 'F3']);
		expect([...positions(1, 'landmarks', 'treble')].sort()).toEqual(['C4', 'C5', 'G4', 'G5']);
		expect([...positions(1, 'landmarks', 'bass')].every((p) => LANDMARKS.bass.includes(p))).toBe(
			true
		);
		expect(notesOf(1, 'anchors').run.key.fifths).toBe(0);
	});

	it.each(['treble', 'bass'] as const)(
		'marks every landmark on the %s clef, the high ones and the low ones',
		(staff) => {
			const marked = new Set<string>();
			for (let seed = 1; seed <= 20; seed++) {
				const prefs = {
					...SIGHT_READING_DEFAULTS,
					staff,
					level: 1 as Level,
					exercise: 'landmarks' as const
				};
				const run = createExercise(prefs, seed);
				run.parts[0].measures.forEach((measure, m) =>
					measure.forEach((note, n) => {
						if (!note.pitch) return;
						const label = `${note.pitch.letter}${note.pitch.octave}`;
						const isLandmark = note.pitch.accidental === 0 && LANDMARKS[staff].includes(label);
						expect(run.referenceIds.has(`p0m${m}n${n}`), label).toBe(isLandmark);
						if (isLandmark) marked.add(label);
					})
				);
			}
			expect([...marked].sort()).toEqual([...LANDMARKS[staff]].sort());
		}
	);

	it.each([
		[2, 'stepsAbove', ['D4', 'A4', 'D5', 'A5']],
		[2, 'stepsBelow', ['B3', 'F4', 'B4', 'F5']],
		[3, 'thirdsAbove', ['E4', 'B4', 'E5', 'B5']],
		[3, 'thirdsBelow', ['A3', 'E4', 'A4', 'E5']]
	] as const)('level %i · %s adds only those notes to the landmarks', (level, drill, added) => {
		const read = positions(level, drill, 'treble');
		const allowed = [...LANDMARKS.treble, ...added];
		expect([...read].every((p) => allowed.includes(p))).toBe(true);
		expect(added.some((p) => read.has(p))).toBe(true);
	});

	it('reaches every note around the treble staff by the end of the tutorial', () => {
		expect([...pitchPool('treble', 'near')].sort()).toEqual(
			[
				'A3',
				'B3',
				'C4',
				'D4',
				'E4',
				'F4',
				'G4',
				'A4',
				'B4',
				'C5',
				'D5',
				'E5',
				'F5',
				'G5',
				'A5',
				'B5'
			].sort()
		);
	});

	it.each([
		[4, 6, false],
		[5, 4, true],
		[6, 3, false],
		[7, 2, true]
	] as const)(
		'level %i reads one value, %i ticks, before a held last note',
		(level, ticks, triplet) => {
			for (const drill of ['at60', 'at80', 'at100'] as const) {
				for (const seed of SEEDS) {
					const { notes } = notesOf(level, drill, 'treble', seed);
					notes.slice(0, -1).forEach((note) => {
						expect(note.ticks).toBe(ticks);
						expect(Boolean(note.triplet)).toBe(triplet);
					});
				}
			}
		}
	);

	it.each([4, 5, 6, 7] as const)('level %i goes from 60 up to 100 beats a minute', (level) => {
		expect(drillsAt(level)).toEqual(['at60', 'at80', 'at100']);
		expect(drillsAt(level).map((drill) => readingContent(level, drill).tempo)).toEqual([
			60, 80, 100
		]);
	});

	it.each([
		[4, 2],
		[5, 3],
		[6, 4],
		[7, 6]
	] as const)('level %i keeps a note on time for its own beat only', (level, perBeat) => {
		for (const drill of drillsAt(level)) {
			const { tempo, toleranceMs } = readingContent(level, drill);
			expect(toleranceMs * 2).toBeLessThan(60000 / tempo / perBeat);
		}
	});

	it.each(LEVELS)('level %i writes 8, 12 or 16 bars', (level) => {
		for (const drill of drillsAt(level)) {
			expect([8, 12, 16]).toContain(readingContent(level, drill).bars);
		}
	});

	it('keeps triplets in simple time when 6/8 is chosen in the options', () => {
		const run = createExercise(
			{ ...SIGHT_READING_DEFAULTS, level: 5, exercise: 'at60', meter: '6/8' },
			3
		);
		expect(run.meter.unit).toBe(4);
		expect(
			createExercise({ ...SIGHT_READING_DEFAULTS, level: 4, exercise: 'at60', meter: '6/8' }, 3)
				.meter
		).toEqual({ beats: 6, unit: 8 });
	});

	it('falls back to the level’s first drill when the saved one isn’t graded there', () => {
		expect(readingContent(1, 'review')).toBe(readingContent(1, 'anchors'));
		expect(drillsAt(8)).toEqual(['dotted', 'syncopation', 'compound', 'review']);
	});
});
