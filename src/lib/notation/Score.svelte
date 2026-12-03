<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { scoreLines } from './layout';
	import type { Score } from './model';
	import type { ScoreLayout } from './render';

	interface Props {
		score: Score;
		preferredPerLine?: number;
		label?: string;
		layout?: ScoreLayout | null;
		hidden?: boolean;
	}

	let {
		score,
		preferredPerLine = 4,
		label = m.score_default_label(),
		layout = $bindable(null),
		hidden = false
	}: Props = $props();

	let host = $state<HTMLDivElement>();
	let width = $state(0);
	// The room the score will take, kept while the renderer loads so nothing below it jumps.
	const room = $derived(
		width >= 120 ? scoreLines(score, Math.floor(width), preferredPerLine).height : 0
	);

	const renderer = import('./render').then(async (module) => {
		await module.notationFontsReady;
		return module;
	});

	$effect(() => {
		const target = host;
		const options = { width: Math.floor(width), preferredPerLine };
		const current = score;
		if (!target || width < 120) return;
		let stale = false;
		void renderer.then(({ renderScore }) => {
			if (!stale) layout = renderScore(target, current, options);
		});
		return () => {
			stale = true;
		};
	});
</script>

<figure class="score" class:hidden aria-label={label} bind:clientWidth={width}>
	<div bind:this={host} class="canvas" style:min-height="{room}px"></div>
</figure>

<style>
	.score {
		margin: 0;
		width: 100%;
		position: relative;
	}

	.canvas :global(svg) {
		display: block;
		max-width: 100%;
		height: auto;
	}

	.hidden .canvas {
		visibility: hidden;
	}
</style>
