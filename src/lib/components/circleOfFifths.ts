import { ALL_ROOTS, type PitchClassName, pitchClassOf } from '#lib/music/pitch.ts';

/** The twelve roots clockwise by fifths from C at the top (anticlockwise, by fourths). */
export const CIRCLE_OF_FIFTHS: readonly PitchClassName[] = Array.from(
	{ length: 12 },
	(_, step) => (step * 7) % 12
).flatMap((pc) => ALL_ROOTS.filter((root) => pitchClassOf(root) === pc));

export interface Point {
	x: number;
	y: number;
}

export interface Segment {
	from: Point;
	to: Point;
}

const round = (value: number): number => Math.round(value * 100) / 100;

const corner = (k: number, radius: number): Point => {
	const angle = (Math.PI / 3) * k;
	return { x: 50 + radius * Math.sin(angle), y: 50 - radius * Math.cos(angle) };
};

/**
 * Where the i-th of the twelve buttons sits on a hexagon with a corner at the top, in percent
 * of the box, clockwise: the even steps on the corners, the odd ones halfway along the edges.
 */
export function hexagonPosition(index: number, radius = 42): Point {
	const k = Math.floor(index / 2);
	const a = corner(k, radius);
	const b = index % 2 === 0 ? a : corner(k + 1, radius);
	return { x: round((a.x + b.x) / 2), y: round((a.y + b.y) / 2) };
}

/**
 * The hexagon's outline as twelve segments between neighbouring buttons, each shortened by
 * `trim` at both ends so it stops short of the buttons instead of running under them.
 */
export function hexagonEdges(radius = 42, trim = 8): Segment[] {
	return Array.from({ length: 12 }, (_, i) => {
		const a = hexagonPosition(i, radius);
		const b = hexagonPosition((i + 1) % 12, radius);
		const length = Math.hypot(b.x - a.x, b.y - a.y);
		const ux = (b.x - a.x) / length;
		const uy = (b.y - a.y) / length;
		return {
			from: { x: round(a.x + ux * trim), y: round(a.y + uy * trim) },
			to: { x: round(b.x - ux * trim), y: round(b.y - uy * trim) }
		};
	});
}
