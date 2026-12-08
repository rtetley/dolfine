import { describe, expect, it } from 'vitest';
import { type ChordRef, chordSymbol, toneInterval } from './chords';
import { MODES } from './scales';
import { noteName, pitchLabel } from './pitch';
import { checkMotion, checkSheet, solveSheet, solveWithAlternation } from './voiceLeading';
import {
	candidateVoicings,
	lowIntervalViolations,
	rangeProblems,
	realizeVoicing,
	voicingSpec
} from './voicings';

const names = (chord: ChordRef, type: 'A' | 'B') => {
	const voicing = realizeVoicing(chord, type, 47);
	return `${voicing.lh.map((p) => noteName(p)).join(' ')} / ${voicing.rh.map((p) => noteName(p)).join(' ')}`;
};

const B = { letter: 'B', accidental: 0 } as const;
const E = { letter: 'E', accidental: 0 } as const;

const F = { letter: 'F', accidental: 0 } as const;

describe('plain seventh chords, before tensions', () => {
	it('voice a major ninth in the standard places', () => {
		expect(names({ root: F, mode: 'major:4' }, 'A')).toBe('F E / A C G');
		expect(names({ root: F, mode: 'major:4' }, 'B')).toBe('F A E / G C');
	});

	it('double the seventh or the third on half-diminished chords only', () => {
		expect(names({ root: B, mode: 'major:7' }, 'A')).toBe('B A / D F A');
		expect(names({ root: B, mode: 'major:7' }, 'B')).toBe('B D A / D F');
	});

	it('put the root on top of a diminished chord', () => {
		expect(names({ root: B, mode: 'harmonicMinor:7' }, 'A')).toBe('B A♭ / D F B');
		expect(names({ root: B, mode: 'harmonicMinor:7' }, 'B')).toBe('B D A♭ / B F');
	});

	it('give Phrygian the eleventh in place of a clashing ninth', () => {
		expect(names({ root: E, mode: 'major:3' }, 'A')).toBe('E D / G B A');
		expect(names({ root: E, mode: 'major:3' }, 'B')).toBe('E G D / B A');
	});

	it('put the root on top of other chords whose ninth would clash', () => {
		expect(names({ root: E, mode: 'harmonicMinor:5' }, 'A')).toBe('E D / G♯ B E');
		expect(names({ root: F, mode: 'harmonicMinor:6' }, 'A')).toBe('F E / A C F');
	});

	it('never double the third or the seventh outside half-diminished chords', () => {
		for (const mode of MODES) {
			if (mode.seventhSuffix.startsWith('ø')) continue;
			for (const tensions of [false, true]) {
				for (const type of ['A', 'B'] as const) {
					const { lh, rh } = voicingSpec({ mode: mode.id, tensions }, type);
					const tokens = [...lh, ...rh];
					expect(tokens.filter((t) => t === 3).length, `${mode.id} ${type}`).toBeLessThan(2);
					expect(tokens.filter((t) => t === 7).length, `${mode.id} ${type}`).toBeLessThan(2);
				}
			}
		}
	});
});

describe('chords with their tensions', () => {
	it('play the ♯11 that Δ7(♯11) names', () => {
		expect(names({ root: F, mode: 'major:4', tensions: true }, 'A')).toBe('F E / A G B');
		expect(names({ root: F, mode: 'major:4', tensions: true }, 'B')).toBe('F A E / G B');
	});

	it('keep Phrygian a -7 with its eleventh rather than a sus chord', () => {
		expect(names({ root: E, mode: 'major:3', tensions: true }, 'A')).toBe('E D / G B A');
	});

	it('voice Locrian with the 11th', () => {
		expect(names({ root: B, mode: 'major:7', tensions: true }, 'A')).toBe('B A / D F E');
		expect(names({ root: B, mode: 'major:7', tensions: true }, 'B')).toBe('B D A / F E');
	});

	it('voice Altered with ♭13 and ♯9', () => {
		expect(names({ root: B, mode: 'melodicMinor:7', tensions: true }, 'A')).toBe('B A / D♯ G D');
		expect(names({ root: B, mode: 'melodicMinor:7' }, 'B')).toBe('B D♯ A / D G');
	});

	it('voice Ultralocrian without tensions', () => {
		expect(names({ root: B, mode: 'harmonicMinor:7', tensions: true }, 'A')).toBe('B A♭ / D F B');
	});
});

describe('ranges', () => {
	it('flags intervals under the low interval limit', () => {
		expect(lowIntervalViolations([45, 48])).toEqual([0]);
		expect(lowIntervalViolations([48, 51])).toEqual([]);
	});

	it('only offers candidates within the hand limits', () => {
		const candidates = candidateVoicings(
			{ root: { letter: 'D', accidental: 0 }, mode: 'major:2' },
			'A'
		);
		expect(candidates.length).toBeGreaterThan(0);
		candidates.forEach((voicing) => expect(rangeProblems(voicing)).toEqual([]));
	});
});

const iiVI: ChordRef[] = [
	{ root: { letter: 'D', accidental: 0 }, mode: 'major:2' },
	{ root: { letter: 'G', accidental: 0 }, mode: 'major:5' },
	{ root: { letter: 'C', accidental: 0 }, mode: 'major:1' }
];

describe('voice leading', () => {
	it('solves a major II–V–I with alternating voicings', () => {
		const solved = solveWithAlternation(iiVI);
		expect(solved).not.toBeNull();
		const answers = solved?.voicings.map((v) => v.midis) ?? [];
		expect(checkSheet(solved?.entries ?? [], answers)).toEqual([]);
		expect(solved?.voicings.map((v) => v.notes.map((p) => pitchLabel(p)).join(' '))).toEqual([
			'D3 C4 F4 A4 E5',
			'G3 B3 F4 A4 D5',
			'C3 B3 E4 G4 D5'
		]);
	});

	it('rejects upper-voice leaps', () => {
		const violations = checkMotion([50, 60, 65, 69, 76], [43, 59, 65, 69, 70], 1);
		expect(violations.map((v) => v.rule)).toEqual(['step']);
	});

	it('flags a common tone that moves', () => {
		const violations = checkMotion([50, 60, 65, 69, 76], [55, 59, 64, 69, 74], 1);
		expect(violations.some((v) => v.rule === 'common-tone')).toBe(true);
	});

	it('rejects a voicing in the wrong order', () => {
		const entries = [{ chord: iiVI[0], type: 'A' as const }];
		expect(checkSheet(entries, [[50, 53, 60, 69, 76]])[0]?.rule).toBe('voicing');
	});

	it('solves a single chord sheet', () => {
		expect(solveSheet([{ chord: iiVI[0], type: 'B' }])).toHaveLength(1);
	});
});

describe('every chord plays what its symbol names', () => {
	const C = { letter: 'C', accidental: 0 } as const;

	it.each(MODES.map((mode) => mode.id))('%s, plain and with tensions', (mode) => {
		for (const type of ['A', 'B'] as const) {
			const plain = voicingSpec({ mode }, type);
			const plainTokens = [...plain.lh, ...plain.rh];
			if (mode !== 'melodicMinor:7' && plainTokens.includes(9)) {
				expect(toneInterval(mode, 9).semitones, `${mode} ${type} plain ninth`).toBe(14);
			}

			const full = voicingSpec({ mode, tensions: true }, type);
			const tokens = [...full.lh, ...full.rh];
			const symbol = chordSymbol({ root: C, mode, tensions: true });
			expect(new Set(tokens).size, symbol).toBeGreaterThanOrEqual(4);
			if (symbol.includes('♯11')) expect(tokens, symbol).toContain(11);
			if (symbol.includes('♭13')) expect(tokens, symbol).toContain(13);
			if (symbol.includes('♭9')) expect(tokens, symbol).toContain(9);
			if (symbol.includes('sus4')) expect(tokens, symbol).toContain(4);
			if (symbol.startsWith('C-')) expect(tokens, symbol).toContain(3);
		}
	});
});
