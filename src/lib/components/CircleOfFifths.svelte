<script lang="ts">
	import type { Snippet } from 'svelte';
	import { noteName, pitchClassOf } from '#lib/music/pitch.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { CIRCLE_OF_FIFTHS, hexagonEdges, hexagonPosition } from './circleOfFifths';

	interface Props {
		/** The chosen pitch class, or null. */
		value: number | null;
		label: string;
		disabled?: boolean;
		/** A second click on the chosen note clears it. */
		onchange: (value: number | null) => void;
		/** Drawn in the middle of the hexagon, such as the parent-scale toggle. */
		center?: Snippet;
	}

	let { value, label, disabled = false, onchange, center }: Props = $props();

	/** In percent of the box; the button diameter (13cqi) plus a small gap on each side. */
	const RADIUS = 42;
	const TRIM = 8;

	const notes = CIRCLE_OF_FIFTHS.map((root, i) => ({
		root,
		pc: pitchClassOf(root),
		at: hexagonPosition(i, RADIUS)
	}));
	const edges = hexagonEdges(RADIUS, TRIM);
</script>

<div class="circle" role="group" aria-label={label}>
	<svg class="edges" viewBox="0 0 100 100" aria-hidden="true">
		{#each edges as { from, to }, i (i)}
			<line x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
		{/each}
	</svg>
	{#each notes as { root, pc, at } (pc)}
		<button
			type="button"
			class="note"
			style:left="{at.x}%"
			style:top="{at.y}%"
			aria-pressed={value === pc}
			{disabled}
			onclick={() => onchange(value === pc ? null : pc)}
		>
			{noteName(root, settings.noteNames)}
		</button>
	{/each}
	{#if center}<div class="center">{@render center()}</div>{/if}
</div>

<style>
	.circle {
		position: relative;
		width: 15.5rem;
		max-width: 100%;
		aspect-ratio: 1;
		container-type: inline-size;
	}

	.edges {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}

	.edges line {
		stroke: var(--rule);
		stroke-width: 1;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
	}

	.note {
		position: absolute;
		display: grid;
		place-items: center;
		width: 13cqi;
		height: 13cqi;
		min-height: 0;
		padding: 0;
		border-radius: 50%;
		transform: translate(-50%, -50%);
		font-variant-numeric: lining-nums;
	}

	/* Inside the hexagon's inner edges: its apothem less half a button, on each side. */
	.center {
		position: absolute;
		inset: 0;
		margin: auto;
		width: 58cqi;
		height: 58cqi;
		display: grid;
		place-content: center;
	}

	.note[aria-pressed='true'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
</style>
