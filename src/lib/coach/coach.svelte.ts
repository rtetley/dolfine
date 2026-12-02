import { calmCoach, type CoachAnswer, coachAfter, type CoachState } from './coach';

/** The tutor's state for the session: exercise pages report answers, the avatar reads it. */
class CoachStore {
	state = $state<CoachState>(calmCoach());

	answer(answer: CoachAnswer): void {
		this.state = coachAfter(this.state, answer);
	}

	dismiss(): void {
		this.state = { ...this.state, advice: null };
	}
}

export const coach = new CoachStore();
