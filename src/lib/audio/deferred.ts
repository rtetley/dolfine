/**
 * Notes sent to the sampler for a future time can't be taken back, so a stopped clip would
 * keep playing its later notes. Notes further ahead than the lookahead wait here instead, and
 * reach the sampler shortly before they sound, still at their exact time; `cancelAll` drops
 * the ones still waiting.
 */
export class DeferredNotes {
	readonly #pending = new Set<ReturnType<typeof setTimeout>>();

	constructor(
		readonly lookaheadSeconds = 0.5,
		readonly clock: () => number = () => 0
	) {}

	/** Runs `send` now if `at` is within the lookahead, else shortly before `at`. */
	schedule(at: number, send: () => void): void {
		const wait = at - this.clock() - this.lookaheadSeconds;
		if (wait <= 0) {
			send();
			return;
		}
		const timer = setTimeout(() => {
			this.#pending.delete(timer);
			send();
		}, wait * 1000);
		this.#pending.add(timer);
	}

	cancelAll(): void {
		this.#pending.forEach(clearTimeout);
		this.#pending.clear();
	}

	get size(): number {
		return this.#pending.size;
	}
}
