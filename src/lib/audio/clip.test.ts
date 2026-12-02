import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./engine', () => ({
	ensureAudio: vi.fn(() => Promise.resolve()),
	stopAll: vi.fn()
}));

const { ClipPlayer } = await import('./clip.svelte');
const { stopAll } = await import('./engine');

describe('ClipPlayer', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.mocked(stopAll).mockClear();
	});
	afterEach(() => vi.useRealTimers());

	it('ignores a second play until the clip has finished', async () => {
		const player = new ClipPlayer();
		const start = vi.fn(() => 2);
		const first = player.play(start);
		const second = player.play(start);
		await Promise.all([first, second]);
		expect(start).toHaveBeenCalledOnce();
		expect(player.playing).toBe(true);

		vi.advanceTimersByTime(2000);
		expect(player.playing).toBe(false);
		await player.play(start);
		expect(start).toHaveBeenCalledTimes(2);
	});

	it('never starts a clip stopped while the audio was loading', async () => {
		const player = new ClipPlayer();
		const start = vi.fn(() => 1);
		const pending = player.play(start);
		player.stop();
		await pending;
		expect(start).not.toHaveBeenCalled();
		expect(player.playing).toBe(false);
	});

	it('silences everything still scheduled when stopped', async () => {
		const player = new ClipPlayer();
		await player.play(() => 5);
		player.stop();
		expect(stopAll).toHaveBeenCalled();
		expect(player.playing).toBe(false);
	});
});
