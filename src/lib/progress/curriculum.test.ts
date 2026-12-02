import { describe, expect, it } from 'vitest';
import { exercisesAt, nextExercise } from './curriculum';

describe('nextExercise', () => {
	const none = (): boolean => false;

	it('moves to the following exercise of the level', () => {
		expect(nextExercise('theory', 1, 'name-mode', none)).toBe('write-mode');
	});

	it('wraps round to an earlier exercise still to pass', () => {
		const drills = exercisesAt('theory', 2);
		const last = drills.at(-1) ?? '';
		expect(nextExercise('theory', 2, last, none)).toBe(drills[0]);
		expect(nextExercise('theory', 2, last, (drill) => drill === drills[0])).toBe(drills[1]);
	});

	it('skips exercises already passed', () => {
		const drills = exercisesAt('theory', 2);
		const passed = (drill: string): boolean => drill === drills[1];
		expect(nextExercise('theory', 2, drills[0] ?? '', passed)).toBe(drills[2]);
	});

	it('returns null once every exercise of the level is passed', () => {
		expect(nextExercise('theory', 1, 'name-mode', (drill) => drill === 'write-mode')).toBeNull();
		expect(nextExercise('ear', 3, exercisesAt('ear', 3)[0] ?? '', () => true)).toBeNull();
	});
});
