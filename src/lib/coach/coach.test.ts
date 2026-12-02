import { describe, expect, it } from 'vitest';
import { ADVICE_AFTER, calmCoach, type CoachAnswer, coachAfter, type CoachState } from './coach';

const play = (answers: readonly CoachAnswer[], from: CoachState = calmCoach()): CoachState =>
	answers.reduce(coachAfter, from);
const answer = (item: string, correct: boolean, exercise = 'Chords'): CoachAnswer => ({
	exercise,
	item,
	correct
});

describe('the tutor', () => {
	it('is pleased by a right answer and concerned by a wrong one', () => {
		expect(play([answer('Δ7', true)]).mood).toBe('pleased');
		expect(play([answer('Δ7', false)]).mood).toBe('concerned');
		expect(calmCoach().mood).toBe('calm');
	});

	it('advises work on an item missed again and again, even between right answers', () => {
		const state = play([
			answer('ø7', false),
			answer('Δ7', true),
			answer('ø7', false),
			answer('-7', true),
			answer('ø7', false)
		]);
		expect(state.advice).toEqual({ kind: 'item', item: 'ø7', count: ADVICE_AFTER });
	});

	it('advises slowing down after misses in a row on different items', () => {
		const state = play([answer('Δ7', false), answer('-7', false), answer('7', false)]);
		expect(state.advice).toEqual({ kind: 'exercise', exercise: 'Chords', count: 3 });
	});

	it('stays quiet below the threshold, and a right answer clears the advice', () => {
		expect(play([answer('Δ7', false), answer('-7', false)]).advice).toBeNull();
		const advised = play([answer('ø7', false), answer('ø7', false), answer('ø7', false)]);
		const after = coachAfter(advised, answer('ø7', true));
		expect(after.advice).toBeNull();
		expect(after.missesByItem).toEqual({});
	});

	it('starts afresh on another exercise', () => {
		const state = play([
			answer('ø7', false, 'Chords'),
			answer('ø7', false, 'Chords'),
			answer('ø7', false, 'Voicings')
		]);
		expect(state.missesByItem).toEqual({ ø7: 1 });
		expect(state.advice).toBeNull();
	});
});

describe('what the tutor names', () => {
	it('names a chord question by its quality, whatever its root', async () => {
		const { theoryItem } = await import('#lib/modules/theory/coachItem.ts');
		const { createQuestion, THEORY_DEFAULTS } = await import('#lib/modules/theory/questions.ts');
		const question = createQuestion({ ...THEORY_DEFAULTS, exercise: 'name-chord', level: 2 }, 4);
		expect(theoryItem(question, 'en')).toMatch(/^(Δ7|-7|7|ø7)$/);
	});

	it('names an interval question by its interval', async () => {
		const { earItem } = await import('#lib/modules/ear/coachItem.ts');
		const item = earItem(
			{
				kind: 'intervals',
				notes: [60, 67],
				harmonic: false,
				answer: '7',
				options: [{ id: '7', label: 'Perfect fifth' }]
			},
			'en'
		);
		expect(item).toBe('Perfect fifth');
	});
});
