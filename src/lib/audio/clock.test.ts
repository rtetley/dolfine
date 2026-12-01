import { describe, expect, it } from 'vitest';
import { heardElapsedMs } from './clock';

describe('heardElapsedMs', () => {
	it('is zero when the scheduled sound is heard, not when it is rendered', () => {
		expect(heardElapsedMs({ currentTime: 4, outputLatency: 0.2 }, 4)).toBeCloseTo(-200);
		expect(heardElapsedMs({ currentTime: 4.2, outputLatency: 0.2 }, 4)).toBeCloseTo(0);
	});

	it('assumes no latency when the browser does not report one', () => {
		expect(heardElapsedMs({ currentTime: 4.5 }, 4)).toBeCloseTo(500);
	});

	it('places an event that happened before now', () => {
		expect(heardElapsedMs({ currentTime: 5, outputLatency: 0 }, 4, 30)).toBeCloseTo(970);
	});
});
