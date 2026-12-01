export type AudioClock = Pick<AudioContext, 'currentTime'> &
	Partial<Pick<AudioContext, 'outputLatency'>>;

/**
 * Milliseconds since the sound scheduled at `since` was heard, `agoMs` before now. Read it afresh
 * each time: the audio clock pauses when the output does, so it can't be mapped once onto
 * `performance.now()`. Safari doesn't report an output latency.
 */
export const heardElapsedMs = (clock: AudioClock, since: number, agoMs = 0): number =>
	(clock.currentTime - (clock.outputLatency ?? 0) - since) * 1000 - agoMs;
