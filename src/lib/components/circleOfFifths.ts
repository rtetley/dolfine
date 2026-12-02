import { ALL_ROOTS, type PitchClassName, pitchClassOf } from '#lib/music/pitch.ts';

/** The twelve roots clockwise by fifths from C at the top (anticlockwise, by fourths). */
export const CIRCLE_OF_FIFTHS: readonly PitchClassName[] = Array.from(
	{ length: 12 },
	(_, step) => (step * 7) % 12
).flatMap((pc) => ALL_ROOTS.filter((root) => pitchClassOf(root) === pc));

/** Where the n-th of `count` buttons sits, in percent of the circle's box, from the top clockwise. */
export function circlePosition(
	index: number,
	count: number,
	radius = 40
): { x: number; y: number } {
	const angle = (2 * Math.PI * index) / count;
	const round = (value: number): number => Math.round(value * 100) / 100;
	return { x: round(50 + radius * Math.sin(angle)), y: round(50 - radius * Math.cos(angle)) };
}
