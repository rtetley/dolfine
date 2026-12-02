import { describe, expect, it } from 'vitest';
import { noteName, pitchClassOf } from '#lib/music/pitch.ts';
import { CIRCLE_OF_FIFTHS, hexagonEdges, hexagonPosition } from './circleOfFifths';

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

	it('places C on the top corner, then clockwise round a hexagon', () => {
		expect(hexagonPosition(0, 40)).toEqual({ x: 50, y: 10 });
		expect(hexagonPosition(3, 40)).toEqual({ x: 84.64, y: 50 });
		expect(hexagonPosition(6, 40)).toEqual({ x: 50, y: 90 });
		expect(hexagonPosition(9, 40)).toEqual({ x: 15.36, y: 50 });
	});

	it('puts the odd steps halfway along the edges', () => {
		const a = hexagonPosition(0, 40);
		const b = hexagonPosition(2, 40);
		expect(hexagonPosition(1, 40)).toEqual({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
	});

	it('draws twelve edges that stop short of the buttons', () => {
		const edges = hexagonEdges(40, 6);
		expect(edges).toHaveLength(12);
		const first = edges[0];
		const c = hexagonPosition(0, 40);
		expect(Math.hypot(first.from.x - c.x, first.from.y - c.y)).toBeCloseTo(6, 1);
		for (const { from, to } of edges) {
			expect(Math.hypot(to.x - from.x, to.y - from.y)).toBeCloseTo(20 - 12, 1);
		}
	});
});
