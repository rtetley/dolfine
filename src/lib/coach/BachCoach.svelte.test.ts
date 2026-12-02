import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import BachCoach from './BachCoach.svelte';
import { coach } from './coach.svelte';

describe('BachCoach', () => {
	it('advises after the same item is missed three times, until thanked', async () => {
		const screen = await render(BachCoach);
		await expect.element(screen.getByRole('complementary', { name: /Bach/ })).toBeVisible();
		for (let i = 0; i < 3; i++) coach.answer({ exercise: 'Chords', item: 'ø7', correct: false });
		await expect.element(screen.getByText(/ø7 has caught you out 3 times/)).toBeVisible();
		await screen.getByRole('button', { name: 'Thank you, maestro' }).click();
		await expect.element(screen.getByText(/caught you out/)).not.toBeInTheDocument();
	});
});
