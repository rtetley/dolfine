import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CircleOfFifths from './CircleOfFifths.svelte';

describe('CircleOfFifths', () => {
	it('offers the twelve roots as toggles and reports the chosen pitch class', async () => {
		const onchange = vi.fn();
		const screen = await render(CircleOfFifths, { value: null, label: 'Root', onchange });
		await expect.element(screen.getByRole('group', { name: 'Root' })).toBeVisible();
		expect(screen.getByRole('button').all()).toHaveLength(12);
		await screen.getByRole('button', { name: 'E♭' }).click();
		expect(onchange).toHaveBeenLastCalledWith(3);
	});

	it('shows the chosen root pressed, and clears it on a second click', async () => {
		const onchange = vi.fn();
		const screen = await render(CircleOfFifths, { value: 7, label: 'Root', onchange });
		const g = screen.getByRole('button', { name: 'G' });
		await expect.element(g).toHaveAttribute('aria-pressed', 'true');
		await expect
			.element(screen.getByRole('button', { name: 'C' }))
			.toHaveAttribute('aria-pressed', 'false');
		await g.click();
		expect(onchange).toHaveBeenLastCalledWith(null);
	});
});
