import { describe, expect, it } from 'vitest';
import { noteName, pitchClassOf } from '#lib/music/pitch.ts';
import { CIRCLE_OF_FIFTHS, circlePosition } from './circleOfFifths';

describe('circle of fifths', () => {
	it('goes round by fifths from C, spelled as the keys are', () => {
		expect(CIRCLE_OF_FIFTHS.map((root) => noteName(root))).toEqual([
			'C',
			'G',
			'D',
			'A',
			'E',
			'B',
			'F♯',
			'D♭',
			'A♭',
			'E♭',
			'B♭',
			'F'
		]);
		expect(new Set(CIRCLE_OF_FIFTHS.map(pitchClassOf)).size).toBe(12);
	});

	it('places C at the top, then clockwise', () => {
		expect(circlePosition(0, 12)).toEqual({ x: 50, y: 10 });
		expect(circlePosition(3, 12)).toEqual({ x: 90, y: 50 });
		expect(circlePosition(6, 12)).toEqual({ x: 50, y: 90 });
		expect(circlePosition(9, 12)).toEqual({ x: 10, y: 50 });
	});
});
