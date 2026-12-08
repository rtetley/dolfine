import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import TierPicker from './TierPicker.svelte';

describe('TierPicker', () => {
	it('offers the open tiers, locks the others and says what the next one needs', async () => {
		const onpick = vi.fn();
		const screen = await render(TierPicker, { tier: 1, open: 1, passes: 2, onpick });
		await expect
			.element(screen.getByRole('button', { name: 'Up to a fifth' }))
			.toHaveAttribute('aria-pressed', 'true');
		await expect.element(screen.getByRole('button', { name: 'Up to an octave' })).toBeDisabled();
		await expect
			.element(screen.getByText('2 of 3 passing runs, then: Up to an octave.'))
			.toBeVisible();

		await screen.getByRole('button', { name: 'Steps and thirds' }).click();
		expect(onpick).toHaveBeenCalledWith(0);
	});

	it('says nothing about the next tier when the run is not graded', async () => {
		const screen = await render(TierPicker, { tier: 0, open: 0, onpick: vi.fn() });
		await expect.element(screen.getByText(/passing runs/)).not.toBeInTheDocument();
	});
});
