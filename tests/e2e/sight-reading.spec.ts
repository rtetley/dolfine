import type { Locator, Page } from '@playwright/test';
import { expect, installFakeMidi, seedStorage, test } from './fixtures';

const QUICK_RUN = { mode: 'performance', bars: 1, tempo: 240, previewSeconds: 5, level: 1 };
const SLOW_RUN = { ...QUICK_RUN, bars: 8, tempo: 60 };

const notes = async (score: Locator): Promise<string> =>
	(
		await score
			.locator('.vf-stavenote')
			.evaluateAll((all) => all.map((n) => n.getBoundingClientRect().x.toFixed(0)))
	).join();

const staff = (page: Page): Locator => page.locator('figure.score').first();

/** Through the menus: the clef first, then the main menu. */
async function openMenu(page: Page, clef = 'Treble clef', query = ''): Promise<void> {
	await page.goto(`sight-reading${query}`);
	await page.getByRole('button', { name: clef }).click();
}

const startButton = (page: Page): Locator => page.getByRole('button', { name: /^Start · Level/ });

test.describe('sight reading', () => {
	test('practice mode shows a fresh exercise and keeps time on demand', async ({ page }) => {
		await openMenu(page);
		await page.getByRole('button', { name: /^Options/ }).click();
		await page
			.getByRole('combobox', { name: 'Mode', exact: true })
			.selectOption('Practice · untimed');
		await page.getByRole('button', { name: 'Done' }).click();
		await startButton(page).click();

		const score = page.locator('figure.score svg').first();
		await expect(score).toBeVisible();
		const first = await score.innerHTML();

		const metronome = page.getByRole('button', { name: 'Start metronome' });
		await metronome.click();
		await expect(page.getByRole('button', { name: 'Stop metronome' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await page.getByRole('button', { name: 'Stop metronome' }).click();

		await page.getByRole('button', { name: 'New exercise' }).click();
		await expect.poll(() => score.innerHTML()).not.toBe(first);
	});

	test('a timed run without MIDI ends on an unscored result', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': QUICK_RUN });
		await openMenu(page);
		await startButton(page).click();
		await expect(page.getByText(/Preview · \d+s/)).toBeVisible();
		await page.getByRole('button', { name: 'Start now' }).click();

		await expect(page.getByText(/this run was not scored/)).toBeVisible({ timeout: 15_000 });
		await expect(
			page.getByRole('figure', { name: 'Exercise with results' }).locator('svg')
		).toBeVisible();
		await page.getByRole('button', { name: 'Back to setup' }).click();
		await expect(page.getByRole('region', { name: 'Graded ladder' })).toBeVisible();
	});

	test('a finished run restarts the same exercise without the preview', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': QUICK_RUN });
		await openMenu(page);
		await startButton(page).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByText(/this run was not scored/)).toBeVisible({ timeout: 15_000 });
		const summary = await page.locator('.summary').textContent();

		await page.getByRole('button', { name: 'Restart from the beginning' }).click();
		await expect(page.getByText(/Preview · \d+s/)).toBeHidden();
		await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeVisible();
		await expect(page.locator('.summary')).toHaveText(summary ?? '');
		await expect(page.getByText(/this run was not scored/)).toBeVisible({ timeout: 15_000 });
	});

	test('a timed run with a MIDI keyboard is scored', async ({ page }) => {
		await installFakeMidi(page);
		await seedStorage(page, { 'prefs:sight-reading': QUICK_RUN });
		await openMenu(page);
		await page.getByRole('button', { name: 'Connect MIDI keyboard' }).click();
		await expect(page.getByText('MIDI ready · E2E Keyboard')).toBeVisible();

		await startButton(page).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByText('pitch accuracy')).toBeVisible({ timeout: 15_000 });
		await expect(
			page.getByRole('figure', { name: 'Exercise with results' }).locator('svg')
		).toBeVisible();
	});

	test('the playhead follows the click, even when the audio pauses', async ({ page }) => {
		await page.addInitScript(() => {
			const clicks: number[] = [];
			const prototype = OscillatorNode.prototype;
			const start = Reflect.get<OscillatorNode, 'start'>(prototype, 'start');
			prototype.start = function (when = 0) {
				// Tone also starts a silent oscillator straight away, to unlock audio.
				if (this.context instanceof AudioContext && when > 0.05) {
					clicks.push(when);
					Object.assign(window, { __audio: { context: this.context, clicks } });
				}
				start.call(this, when);
			};
		});
		await seedStorage(page, { 'prefs:sight-reading': { ...SLOW_RUN, meter: '4/4' } });
		await openMenu(page);
		await startButton(page).click();
		await page.getByRole('button', { name: 'Start now' }).click();

		const appeared = await page.waitForFunction(() => {
			if (!document.querySelector('.cursor')) return null;
			const { context, clicks } = (
				window as unknown as { __audio: { context: AudioContext; clicks: number[] } }
			).__audio;
			return { afterDownbeat: context.currentTime - clicks[4] };
		});
		const { afterDownbeat } = (await appeared.jsonValue()) ?? { afterDownbeat: NaN };
		expect(afterDownbeat).toBeGreaterThanOrEqual(0);
		expect(afterDownbeat).toBeLessThan(0.5);

		const [before, after] = await page.evaluate(async () => {
			const { context } = (window as unknown as { __audio: { context: AudioContext } }).__audio;
			const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
			const x = () => parseFloat(document.querySelector<HTMLElement>('.cursor')!.style.left);
			await context.suspend();
			await wait(100);
			const paused = x();
			await wait(600);
			return [paused, x()];
		});
		expect(after).toBeCloseTo(before, 0);
	});

	test('stopping a run keeps the exercise on screen', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': SLOW_RUN });
		await openMenu(page);
		await startButton(page).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeVisible();
		const before = await notes(staff(page));

		await page.getByRole('button', { name: 'Stop' }).click();
		await expect(page.getByText(/^Stopped\./)).toBeVisible();
		await expect(staff(page).locator('svg')).toBeVisible();
		await expect.poll(() => notes(staff(page))).toBe(before);
	});

	test('restarting mid-run starts over with a count-in', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': SLOW_RUN });
		await openMenu(page);
		await startButton(page).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.locator('.caption')).toHaveText('count-in');
		await expect(page.locator('.caption')).not.toHaveText('count-in', { timeout: 10_000 });

		await page.getByRole('button', { name: 'Restart', exact: true }).click();
		await expect(page.locator('.caption')).toHaveText('count-in');
		await expect(page.getByText(/Preview · \d+s/)).toBeHidden();
	});

	test('a stopped exercise can be practised, then played at tempo again', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': SLOW_RUN });
		await openMenu(page);
		await startButton(page).click();
		await page.getByRole('button', { name: 'Stop' }).click();
		const summary = await page.locator('.summary').textContent();

		await page.getByRole('button', { name: 'Practise this exercise' }).click();
		await expect(
			page.getByRole('figure', { name: 'Practice exercise' }).locator('svg')
		).toBeVisible();
		await expect(page.locator('.cursor')).toHaveCount(0);
		await expect(page.locator('.summary')).toHaveText(
			(summary ?? '').replace('· Performance', '· Practice')
		);
		await expect(page.getByText('target ♩ = 60')).toBeVisible();

		const tempo = page.getByRole('spinbutton', { name: /Practice tempo/ });
		await page.getByRole('button', { name: 'Start metronome' }).click();
		await tempo.fill('48');
		await tempo.press('Enter');
		await expect(tempo).toBeEnabled();
		await expect(page.getByRole('button', { name: 'Stop metronome' })).toBeVisible();

		await page.getByRole('button', { name: 'Play it at tempo' }).click();
		await expect(page.getByRole('button', { name: 'Restart', exact: true })).toBeVisible();
		await expect(page.locator('.summary')).toHaveText(summary ?? '');
	});

	test('spoken reading asks for the microphone set-up before the first run', async ({ page }) => {
		await openMenu(page, 'Grand staff (piano)');
		await page.getByRole('button', { name: /^Options/ }).click();
		await page
			.getByRole('combobox', { name: 'Answer with' })
			.selectOption('Your voice: say the note names');

		const setup = page.getByRole('region', { name: 'Microphone set-up' });
		await expect(setup).toContainText('not how high or low you say it');
		await expect(setup).toContainText('Then seven made-up syllables, once each:');
		await expect(setup.getByRole('button', { name: 'Set up the microphone' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Connect MIDI keyboard' })).toHaveCount(0);

		await page.getByRole('button', { name: 'Done' }).click();
		await expect(page.getByText('Sight reading · treble clef')).toBeVisible();
		await expect(startButton(page)).toBeDisabled();
		await expect(startButton(page)).toContainText('Set up the microphone in the options first.');
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Grand staff (piano)' })).toHaveCount(0);
	});

	test('collection mode is announced while on, and can be turned off', async ({ page }) => {
		await seedStorage(page, { 'prefs:sight-reading': { ...QUICK_RUN, input: 'voice' } });
		await openMenu(page, 'Treble clef', '?collect');
		await page.getByRole('button', { name: /^Options/ }).click();
		const notice = page.getByRole('status').filter({ hasText: 'Collection mode is on' });
		await expect(notice).toBeVisible();
		await notice.getByRole('button', { name: 'Turn off' }).click();
		await expect(notice).toHaveCount(0);
		await openMenu(page);
		await page.getByRole('button', { name: /^Options/ }).click();
		await expect(page.getByRole('region', { name: 'Microphone set-up' })).toBeVisible();
		await expect(page.getByText('Collection mode is on')).toHaveCount(0);
	});

	test('the tutorial opens level by level, explaining each step before it is read', async ({
		page
	}) => {
		await openMenu(page);
		await page.getByRole('button', { name: /^Graded ladder/ }).click();
		const first = page.getByRole('region', { name: /Level 1\s*Tutorial: landmark notes/ });
		await expect(first).toContainText('G and middle C on the treble clef');
		const second = page.getByRole('region', {
			name: /Level 2\s*Tutorial: a step from the landmarks/
		});
		await expect(second).toContainText('Locked');
		await expect(second.getByRole('button', { name: /A step below/ })).toBeDisabled();
		await first.getByRole('button', { name: /Clef note and middle C/ }).click();
		await expect(page.getByText(/Level 1/).first()).toBeVisible();
		await expect(page.getByText(/Two notes to start/)).toBeVisible();
		await expect(page.getByRole('figure').first()).toBeVisible();
	});

	test('a calibrated voice can start a spoken reading', async ({ page }) => {
		const take = [[[0, 0]]];
		const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
		await seedStorage(page, {
			'prefs:sight-reading': { ...QUICK_RUN, input: 'voice' },
			settings: { noteNames: 'letters' },
			'voice-profile': {
				version: 3,
				decoys: [take[0]],
				names: 'letters',
				rejectDistance: 1,
				offsetMs: Object.fromEntries(letters.map((letter) => [letter, 0])),
				templates: Object.fromEntries(letters.map((letter) => [letter, take]))
			}
		});
		await openMenu(page);
		await page.getByRole('button', { name: /^Options/ }).click();
		await expect(page.getByText('Microphone set up for C D E F G A B.')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Set up again' })).toBeVisible();
		await page.getByRole('button', { name: 'Done' }).click();
		await startButton(page).click();
		await expect(page.getByText(/Preview · \d+s/)).toBeVisible();
	});

	test('the clef comes first, then the menu that leads to the levels', async ({ page }) => {
		await page.goto('sight-reading');
		await expect(page.getByRole('region', { name: 'Choose a clef' })).toBeVisible();
		await expect(page.getByRole('region', { name: /Level 1/ })).toHaveCount(0);
		await page.getByRole('button', { name: 'Bass clef' }).click();

		const menu = page.getByRole('region', { name: 'What would you like to do?' });
		await expect(menu).toContainText('Sight reading · bass clef');
		await menu.getByRole('button', { name: /^Graded ladder/ }).click();
		await expect(page.getByRole('region', { name: /Level 1\s*Tutorial/ })).toBeVisible();
		await expect(page.getByText(/F and middle C on the bass clef/).first()).toBeVisible();
		await page.getByRole('button', { name: 'Back', exact: true }).click();
		await expect(menu).toBeVisible();
	});

	test('chill mode reads any open level without grading it', async ({ page }) => {
		await seedStorage(page, {
			'prefs:sight-reading': QUICK_RUN,
			progress: { tracks: { 'sight-reading': { unlocked: 4, levels: {} } } }
		});
		await openMenu(page);
		await page.getByRole('button', { name: /^Chill mode/ }).click();
		const chill = page.getByRole('region', { name: 'Chill mode' });
		await expect(chill.getByRole('heading', { level: 3 })).toHaveCount(4);
		const eighths = chill.getByRole('region', { name: /Level 4/ });
		await expect(eighths.getByRole('button', { name: 'Up to a fifth' })).toBeDisabled();
		await eighths.getByRole('button', { name: 'At 80 bpm' }).click();

		await expect(page.getByText('Chill mode · not graded')).toBeVisible();
		await expect(page.getByRole('region', { name: 'Progress on this exercise' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByText(/Chill mode doesn’t listen or check anything/)).toBeVisible({
			timeout: 15_000
		});
		await expect(page.getByRole('button', { name: /Level up|Next level/ })).toHaveCount(0);
		await page.getByRole('button', { name: 'Back to setup' }).click();
		await expect(chill).toBeVisible();
	});

	test('chill mode never asks for the microphone, even set to answer by voice', async ({
		page
	}) => {
		await page.addInitScript(() => {
			Object.assign(window, { __micAsked: 0 });
			navigator.mediaDevices.getUserMedia = () => {
				(window as unknown as { __micAsked: number }).__micAsked++;
				return Promise.reject(new Error('no microphone in chill mode'));
			};
		});
		await seedStorage(page, { 'prefs:sight-reading': { ...QUICK_RUN, input: 'voice' } });
		await openMenu(page);
		await page.getByRole('button', { name: /^Chill mode/ }).click();
		await page.getByRole('button', { name: 'Clef note and middle C' }).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByText(/Chill mode doesn’t listen or check anything/)).toBeVisible({
			timeout: 15_000
		});
		expect(
			await page.evaluate(() => (window as unknown as { __micAsked: number }).__micAsked)
		).toBe(0);
	});

	test('chill mode does not check a MIDI keyboard either', async ({ page }) => {
		await installFakeMidi(page);
		await seedStorage(page, { 'prefs:sight-reading': QUICK_RUN });
		await openMenu(page);
		await page.getByRole('button', { name: 'Connect MIDI keyboard' }).click();
		await expect(page.getByText('MIDI ready · E2E Keyboard')).toBeVisible();
		await page.getByRole('button', { name: /^Chill mode/ }).click();
		await page.getByRole('button', { name: 'Clef note and middle C' }).click();
		await page.getByRole('button', { name: 'Start now' }).click();
		await expect(page.getByText(/Chill mode doesn’t listen or check anything/)).toBeVisible({
			timeout: 15_000
		});
		await expect(page.getByText('pitch accuracy')).toHaveCount(0);
	});

	test('the one-value levels open wider intervals tier by tier', async ({ page }) => {
		await seedStorage(page, {
			'prefs:sight-reading': { ...QUICK_RUN, level: 5, exercise: 'at60' },
			progress: {
				tracks: {
					'sight-reading': { unlocked: 5, levels: {}, tiers: { 5: { open: 1, passes: 2 } } }
				}
			}
		});
		await openMenu(page);
		await startButton(page).click();
		const tiers = page.getByRole('group', { name: 'Intervals' });
		await expect(tiers.getByRole('button', { name: 'Up to a fifth' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
		await expect(tiers.getByRole('button', { name: 'Up to an octave' })).toBeDisabled();
		await expect(page.getByText('2 of 3 passing runs, then: Up to an octave.')).toBeVisible();

		await tiers.getByRole('button', { name: 'Steps and thirds' }).click();
		await expect(tiers.getByRole('button', { name: 'Steps and thirds' })).toHaveAttribute(
			'aria-pressed',
			'true'
		);
	});
});
