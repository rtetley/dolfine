import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { parsePitch } from '#lib/music/pitch.ts';
import { scaleScore } from '#lib/modules/theory/display.ts';
import type { Score as ScoreModel } from './model';
import type { ScoreLayout } from './render';
import Score from './Score.svelte';

const host = (): HTMLElement => {
	const element = document.createElement('div');
	element.style.width = '800px';
	document.body.replaceChildren(element);
	return element;
};

async function renderLayout(
	score: ScoreModel
): Promise<{ layout: ScoreLayout; svg: SVGSVGElement }> {
	let layout: ScoreLayout | null = null;
	const screen = await render(Score, {
		target: host(),
		props: {
			score,
			label: 'Test score',
			get layout() {
				return layout;
			},
			set layout(value) {
				layout = value;
			}
		}
	});
	await expect.element(screen.getByRole('figure', { name: 'Test score' })).toBeVisible();
	await expect.poll(() => layout).not.toBeNull();
	const svg = screen.container.querySelector('svg');
	if (!svg || !layout) throw new Error('score did not render');
	return { layout, svg };
}

describe('Score', () => {
	it('renders a scale with VexFlow and reports where each note sits', async () => {
		const notes = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'].map(parsePitch);
		const { layout, svg } = await renderLayout(scaleScore(notes));
		expect(svg.querySelectorAll('.vf-stavenote')).toHaveLength(8);
		expect(layout.notes.map((n) => n.id)).toEqual(notes.map((_, i) => `s${i}`));
		const xs = layout.notes.map((n) => n.x);
		expect(xs).toEqual([...xs].sort((a, b) => a - b));
	});

	it('wraps long scores onto several systems', async () => {
		const bar = (m: number) =>
			Array.from({ length: 4 }, (_, i) => ({
				id: `${m}-${i}`,
				ticks: 12,
				rest: false,
				pitches: [parsePitch('G4')]
			}));
		const score: ScoreModel = {
			meter: { beats: 4, unit: 4 },
			parts: [{ clef: 'treble', measures: Array.from({ length: 12 }, (_, m) => bar(m)) }]
		};
		const { layout } = await renderLayout(score);
		expect(layout.systems.length).toBeGreaterThan(1);
		expect(new Set(layout.notes.map((n) => n.system)).size).toBe(layout.systems.length);
	});

	it.each([
		['a single staff', ['treble']],
		['a grand staff', ['treble', 'bass']]
	] as const)('frames each system of %s evenly for the cursor', async (_, clefs) => {
		const bar = (m: number) => [
			{ id: `${m}`, ticks: 48, rest: false, pitches: [parsePitch('C4')] }
		];
		const score: ScoreModel = {
			meter: { beats: 4, unit: 4 },
			parts: clefs.map((clef) => ({
				clef,
				measures: Array.from({ length: 8 }, (_, m) => bar(m))
			}))
		};
		const { layout, svg } = await renderLayout(score);
		const lineYs = [
			...new Set(
				[...svg.querySelectorAll('.vf-stave path')].map((path) => {
					const box = (path as SVGGraphicsElement).getBBox();
					return Math.round(box.y);
				})
			)
		].sort((a, b) => a - b);
		const linesPerSystem = clefs.length * 5;
		expect(lineYs).toHaveLength(layout.systems.length * linesPerSystem);

		layout.systems.forEach((system, i) => {
			const lines = lineYs.slice(i * linesPerSystem, (i + 1) * linesPerSystem);
			const above = lines[0] - system.top;
			const below = system.bottom - lines[lines.length - 1];
			expect(above).toBeGreaterThan(0);
			expect(Math.abs(above - below)).toBeLessThanOrEqual(1.5);
		});
	});

	it('beams each triplet with one stem direction and marks it with a 3', async () => {
		const triplet = (m: number, pitches: string[]) =>
			pitches.map((pitch, i) => ({
				id: `${m}-${i}`,
				ticks: 4,
				rest: false,
				triplet: true,
				pitches: [parsePitch(pitch)]
			}));
		const score: ScoreModel = {
			meter: { beats: 2, unit: 4 },
			parts: [
				{
					clef: 'treble',
					measures: [
						[...triplet(0, ['D5', 'B4', 'G4']), ...triplet(1, ['D4', 'F5', 'A4'])],
						[...triplet(2, ['C4', 'E4', 'G4']), ...triplet(3, ['A5', 'F5', 'D5'])]
					]
				}
			]
		};
		const { svg } = await renderLayout(score);
		const tuplets = [...svg.querySelectorAll('.vf-tuplet')];
		expect(tuplets).toHaveLength(4);
		// SMuFL's tuplet3 glyph.
		tuplets.forEach((tuplet) => expect(tuplet.textContent).toBe('\uE883'));

		// Stems go up on the right of the notehead and down on its left.
		const heads = [...svg.querySelectorAll('.vf-notehead')].map((h) => h.getBoundingClientRect());
		const stems = [...svg.querySelectorAll('.vf-stem')].map((stem, i) => {
			const box = stem.getBoundingClientRect();
			return box.left > heads[i].left + heads[i].width / 2 ? 'up' : 'down';
		});
		expect(stems).toHaveLength(12);
		for (let g = 0; g < 12; g += 3) {
			expect(new Set(stems.slice(g, g + 3)).size, `group ${g / 3}`).toBe(1);
		}
	});
});
