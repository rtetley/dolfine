import { onDestroy } from 'svelte';
import { ensureAudio, stopAll } from './engine';

/**
 * Plays one clip at a time for a set of listen buttons. While a clip plays, `playing` is true
 * and further plays are ignored, so a double click can't layer a second playback on the first.
 */
export class ClipPlayer {
	playing = $state(false);
	#generation = 0;
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Starts a clip unless one is playing: `start` schedules it and returns its length in seconds. */
	async play(start: () => number): Promise<void> {
		if (this.playing) return;
		this.playing = true;
		const mine = ++this.#generation;
		try {
			await ensureAudio();
		} catch (error) {
			if (mine === this.#generation) this.playing = false;
			throw error;
		}
		if (mine !== this.#generation) return;
		stopAll();
		const seconds = start();
		this.#timer = setTimeout(() => {
			if (mine === this.#generation) this.playing = false;
		}, seconds * 1000);
	}

	/** Silences the clip, including notes still to come, and frees the buttons. */
	stop(): void {
		this.#generation++;
		clearTimeout(this.#timer);
		this.playing = false;
		stopAll();
	}
}

/** A clip player for the calling component, stopped when the component goes away. */
export function clipPlayer(): ClipPlayer {
	const player = new ClipPlayer();
	onDestroy(() => player.stop());
	return player;
}
