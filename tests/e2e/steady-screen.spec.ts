import type { Locator, Page } from '@playwright/test';
import { expect, installFakeMidi, pressKeys, seedStorage, startDrill, test } from './fixtures';

/** Where an element sits on the page, whatever the scroll: clicking scrolls a button into view. */
const top = (locator: Locator): Promise<number> =>
	locator.evaluate((element) => element.getBoundingClientRect().top + window.scrollY);

async function start(page: Page, level: number, exercise: string): Promise<void> {
	await installFakeMidi(page);
	await seedStorage(page, { settings: { levelLadder: 'open' } });
	await page.goto('theory');
	await page.getByRole('button', { name: 'Connect MIDI keyboard' }).click();
	await startDrill(page, level, exercise);
}

test.describe('steady exercise screen', () => {
	test('checking a voiced chord moves nothing and shows the model above the buttons', async ({
		page
	}) => {
		await start(page, 3, 'Voice the chord');
		await pressKeys(page, [48, 55, 60, 64, 67]);
		await expect(
			page.getByRole('figure', { name: 'Your chord' }).locator('.vf-notehead')
		).toHaveCount(5);
		const check = page.getByRole('button', { name: 'Check' });
		const before = await top(check);
		const staffBefore = await top(page.getByRole('figure', { name: 'Your chord' }));

		await check.click();
		const next = page.getByRole('button', { name: 'Next question' });
		await expect(next).toBeVisible();
		expect(await top(next)).toBeCloseTo(before, 0);
		const staff = page.getByRole('figure', { name: 'Your chord and the model' });
		expect(await top(staff)).toBeCloseTo(staffBefore, 0);
		expect(await top(staff)).toBeLessThan(await top(next));
	});

	test('checking a written mode keeps the buttons where they were', async ({ page }) => {
		await start(page, 1, 'Write the mode');
		await pressKeys(page, [60, 62, 64]);
		const check = page.getByRole('button', { name: 'Check' });
		await page
			.getByRole('group', { name: 'Root' })
			.getByRole('button', { name: 'C', exact: true })
			.click();
		const before = await top(check);

		await check.click();
		const next = page.getByRole('button', { name: 'Next question' });
		await expect(next).toBeVisible();
		expect(await top(next)).toBeCloseTo(before, 0);
	});
});
