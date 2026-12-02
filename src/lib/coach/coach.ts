/**
 * The tutor's reactions to answers. He is pleased by a right answer and concerned by a wrong
 * one; after repeated misses on one item (a chord, an interval, a mode) or on the exercise as a
 * whole, he gives a piece of advice.
 */

export type Mood = 'calm' | 'pleased' | 'concerned';

/** Misses on the same item, or in a row on the exercise, before the tutor speaks up. */
export const ADVICE_AFTER = 3;

export type Advice =
	| { kind: 'item'; item: string; count: number }
	| { kind: 'exercise'; exercise: string; count: number };

export interface CoachState {
	exercise: string | null;
	mood: Mood;
	wrongInARow: number;
	missesByItem: Readonly<Record<string, number>>;
	advice: Advice | null;
}

export interface CoachAnswer {
	/** The exercise's label, as shown to the student. */
	exercise: string;
	/** What the question was about, as shown to the student (G7, a perfect fifth, Dorian). */
	item: string;
	correct: boolean;
}

export const calmCoach = (): CoachState => ({
	exercise: null,
	mood: 'calm',
	wrongInARow: 0,
	missesByItem: {},
	advice: null
});

export function coachAfter(state: CoachState, answer: CoachAnswer): CoachState {
	const current = state.exercise === answer.exercise ? state : calmCoach();
	if (answer.correct) {
		const missesByItem = Object.fromEntries(
			Object.entries(current.missesByItem).filter(([item]) => item !== answer.item)
		);
		return {
			exercise: answer.exercise,
			mood: 'pleased',
			wrongInARow: 0,
			missesByItem,
			advice: null
		};
	}
	const misses = (current.missesByItem[answer.item] ?? 0) + 1;
	const wrongInARow = current.wrongInARow + 1;
	const advice: Advice | null =
		misses >= ADVICE_AFTER
			? { kind: 'item', item: answer.item, count: misses }
			: wrongInARow >= ADVICE_AFTER
				? { kind: 'exercise', exercise: answer.exercise, count: wrongInARow }
				: null;
	return {
		exercise: answer.exercise,
		mood: 'concerned',
		wrongInARow,
		missesByItem: { ...current.missesByItem, [answer.item]: misses },
		advice
	};
}
