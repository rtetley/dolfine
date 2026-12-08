import {
	type ChordFlavour,
	type ChordRef,
	chordTone,
	type ToneToken,
	toneInterval
} from './chords';
import { type Pitch, placeAbove, placeAtOrAbove, toMidi } from './pitch';
import { type ModeId, modeInfo } from './scales';

export type VoicingType = 'A' | 'B';

export interface VoicingSpec {
	lh: readonly ToneToken[];
	rh: readonly ToneToken[];
	alternative: boolean;
}

export interface Voicing {
	type: VoicingType;
	chord: ChordRef;
	lh: Pitch[];
	rh: Pitch[];
	notes: Pitch[];
	midis: number[];
	tokens: ToneToken[];
}

const STANDARD: Record<VoicingType, Omit<VoicingSpec, 'alternative'>> = {
	A: { lh: [1, 7], rh: [3, 5, 9] },
	B: { lh: [1, 3, 7], rh: [9, 5] }
};

type Shape = Record<VoicingType, Omit<VoicingSpec, 'alternative'>>;

const SUS: Shape = {
	A: { lh: [1, 7], rh: [4, 5, 9] },
	B: { lh: [1, 4, 7], rh: [9, 5] }
};

/** A suspended chord without its ninth: the root on top in its place. */
const PLAIN_SUS: Shape = {
	A: { lh: [1, 7], rh: [4, 5, 1] },
	B: { lh: [1, 4, 7], rh: [1, 5] }
};

/** Half-diminished only: the seventh (type A) or the third (type B) doubled in place of the ninth. */
const DOUBLED: Shape = {
	A: { lh: [1, 7], rh: [3, 5, 7] },
	B: { lh: [1, 3, 7], rh: [3, 5] }
};

const ELEVENTH: Shape = {
	A: { lh: [1, 7], rh: [3, 5, 11] },
	B: { lh: [1, 3, 7], rh: [5, 11] }
};

/** The ♯11 a chord's symbol names, over the ninth, in place of the fifth. */
const SHARP_ELEVEN: Shape = {
	A: { lh: [1, 7], rh: [3, 9, 11] },
	B: { lh: [1, 3, 7], rh: [9, 11] }
};

/** The ♭13 a chord's symbol names, over the ninth, in place of the fifth. */
const FLAT_THIRTEEN: Shape = {
	A: { lh: [1, 7], rh: [3, 9, 13] },
	B: { lh: [1, 3, 7], rh: [9, 13] }
};

const ALTERED: Shape = {
	A: { lh: [1, 7], rh: [3, 13, 'sharp9'] },
	B: { lh: [1, 3, 7], rh: ['sharp9', 13] }
};

/** The root on top in place of a ninth that would clash, on chords that aren't minor. */
const ROOT_ON_TOP: Shape = {
	A: { lh: [1, 7], rh: [3, 5, 1] },
	B: { lh: [1, 3, 7], rh: [1, 5] }
};

/** Voicings that carry the tensions in each mode's full chord symbol (from Level 7). */
const WITH_TENSIONS: Partial<Record<ModeId, Shape>> = {
	'major:3': ELEVENTH,
	'major:4': SHARP_ELEVEN,
	'major:7': ELEVENTH,
	'melodicMinor:2': SUS,
	'melodicMinor:4': SHARP_ELEVEN,
	'melodicMinor:5': FLAT_THIRTEEN,
	'melodicMinor:7': ALTERED,
	'harmonicMinor:2': ELEVENTH,
	'harmonicMinor:4': SHARP_ELEVEN,
	'harmonicMinor:5': FLAT_THIRTEEN,
	'harmonicMinor:7': ROOT_ON_TOP
};

/**
 * Plain seventh chords take the standard voicings while their ninth is a major ninth. Only
 * half-diminished chords double their seventh or third. Where the ninth would clash (♭9, ♯9),
 * minor chords take the eleventh instead and the others, diminished included, the root on top.
 */
function plainShape(mode: ModeId): Shape {
	if (mode === 'melodicMinor:7') return ALTERED;
	if (mode === 'melodicMinor:2') return PLAIN_SUS;
	const suffix = modeInfo(mode).seventhSuffix;
	if (suffix.startsWith('ø')) return DOUBLED;
	if (suffix.startsWith('°')) return ROOT_ON_TOP;
	if (toneInterval(mode, 9).semitones === 14) return STANDARD;
	return suffix.startsWith('-') ? ELEVENTH : ROOT_ON_TOP;
}

export function voicingSpec(chord: ChordFlavour, type: VoicingType): VoicingSpec {
	const shape = chord.tensions ? (WITH_TENSIONS[chord.mode] ?? STANDARD) : plainShape(chord.mode);
	return { ...shape[type], alternative: shape !== STANDARD };
}

export const LIMITS = {
	rhTop: 81,
	rhBottom: 55,
	lowestRoot: 40,
	highestRoot: 60
} as const;

const LOW_INTERVAL_LIMITS: Record<number, number> = {
	1: 52,
	2: 51,
	3: 48,
	4: 46,
	5: 46,
	6: 47,
	7: 34,
	8: 41,
	9: 41,
	10: 41,
	11: 41,
	13: 40,
	14: 39
};

export function lowIntervalViolations(midis: readonly number[]): number[] {
	const sorted = [...midis].sort((a, b) => a - b);
	const offending: number[] = [];
	for (let i = 0; i < sorted.length - 1; i++) {
		const lower = sorted[i];
		const limit = LOW_INTERVAL_LIMITS[sorted[i + 1] - lower];
		if (limit !== undefined && lower < limit) offending.push(i);
	}
	return offending;
}

export function realizeVoicing(chord: ChordRef, type: VoicingType, rootMidiFloor: number): Voicing {
	const spec = voicingSpec(chord, type);
	const root = placeAtOrAbove(chord.root, rootMidiFloor);
	const lh: Pitch[] = [root];
	let previous = toMidi(root);
	for (const token of spec.lh.slice(1)) {
		const pitch = placeAbove(chordTone(chord, token).name, previous);
		lh.push(pitch);
		previous = toMidi(pitch);
	}
	const rh: Pitch[] = [];
	for (const token of spec.rh) {
		const pitch = placeAbove(chordTone(chord, token).name, previous);
		rh.push(pitch);
		previous = toMidi(pitch);
	}
	const notes = [...lh, ...rh];
	return {
		type,
		chord,
		lh,
		rh,
		notes,
		midis: notes.map(toMidi),
		tokens: [...spec.lh, ...spec.rh]
	};
}

export type RangeProblem = 'rh-too-high' | 'rh-too-low' | 'root-too-low' | 'low-interval-limit';

export function rangeProblems(voicing: Pick<Voicing, 'lh' | 'rh' | 'midis'>): RangeProblem[] {
	const problems: RangeProblem[] = [];
	const rhMidis = voicing.rh.map(toMidi);
	const root = voicing.lh[0];
	if (rhMidis.some((midi) => midi > LIMITS.rhTop)) problems.push('rh-too-high');
	if (rhMidis.some((midi) => midi < LIMITS.rhBottom)) problems.push('rh-too-low');
	if (root && toMidi(root) < LIMITS.lowestRoot) problems.push('root-too-low');
	if (lowIntervalViolations(voicing.midis).length > 0) problems.push('low-interval-limit');
	return problems;
}

export function candidateVoicings(chord: ChordRef, type: VoicingType): Voicing[] {
	const seen = new Set<string>();
	const candidates: Voicing[] = [];
	for (let floor = LIMITS.lowestRoot; floor <= LIMITS.highestRoot; floor++) {
		const voicing = realizeVoicing(chord, type, floor);
		const key = voicing.midis.join(',');
		if (seen.has(key)) continue;
		seen.add(key);
		if (rangeProblems(voicing).length === 0) candidates.push(voicing);
	}
	return candidates;
}

export function defaultVoicing(chord: ChordRef, type: VoicingType): Voicing {
	const candidates = candidateVoicings(chord, type);
	const middle = candidates[Math.floor((candidates.length - 1) / 2)];
	return middle ?? realizeVoicing(chord, type, 48);
}
