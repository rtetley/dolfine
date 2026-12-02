import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeferredNotes } from './deferred';

describe('DeferredNotes', () => {
	let time = 0;
	const clock = (): number => time;

	beforeEach(() => {
		vi.useFakeTimers();
		time = 0;
	});
	afterEach(() => vi.useRealTimers());

	it('sends a note within the lookahead straight away', () => {
		const send = vi.fn();
		new DeferredNotes(0.5, clock).schedule(0.3, send);
		expect(send).toHaveBeenCalledOnce();
	});

	it('holds a later note until shortly before it sounds', () => {
		const notes = new DeferredNotes(0.5, clock);
		const send = vi.fn();
		notes.schedule(2, send);
		expect(send).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1400);
		expect(send).not.toHaveBeenCalled();
		vi.advanceTimersByTime(100);
		expect(send).toHaveBeenCalledOnce();
		expect(notes.size).toBe(0);
	});

	it('drops the notes still waiting when cancelled', () => {
		const notes = new DeferredNotes(0.5, clock);
		const send = vi.fn();
		notes.schedule(1, send);
		notes.schedule(3, send);
		notes.cancelAll();
		vi.advanceTimersByTime(5000);
		expect(send).not.toHaveBeenCalled();
	});
});
