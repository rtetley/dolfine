import { describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import ParentAnswer from './ParentAnswer.svelte';

describe('ParentAnswer', () => {
	it('puts the parent-scale toggle in the middle of the circle of fifths', async () => {
		const onchange = vi.fn();
		const screen = await render(ParentAnswer, {
			root: null,
			parent: null,
			parents: ['major', 'melodicMinor', 'harmonicMinor'],
			disabled: false,
			onchange
		});
		const circle = screen.getByRole('group', { name: 'Root' }).element();
		const scales = screen.getByRole('group', { name: 'Scale' }).element();
		expect(circle.contains(scales)).toBe(true);

		const box = circle.getBoundingClientRect();
		const inner = scales.getBoundingClientRect();
		const middle = (a: number, b: number) => (a + b) / 2;
		expect(Math.abs(middle(inner.left, inner.right) - middle(box.left, box.right))).toBeLessThan(2);
		expect(Math.abs(middle(inner.top, inner.bottom) - middle(box.top, box.bottom))).toBeLessThan(2);

		await screen.getByRole('button', { name: 'melodic minor' }).click();
		expect(onchange).toHaveBeenLastCalledWith({ root: null, parent: 'melodicMinor' });
	});
});
