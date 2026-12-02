<script lang="ts">
	import { noteName, pitchClassOf } from '#lib/music/pitch.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { CIRCLE_OF_FIFTHS, circlePosition } from './circleOfFifths';

	interface Props {
		/** The chosen pitch class, or null. */
		value: number | null;
		label: string;
		disabled?: boolean;
		/** A second click on the chosen note clears it. */
		onchange: (value: number | null) => void;
	}

	let { value, label, disabled = false, onchange }: Props = $props();

	const notes = CIRCLE_OF_FIFTHS.map((root, i) => ({
		root,
		pc: pitchClassOf(root),
		at: circlePosition(i, CIRCLE_OF_FIFTHS.length)
	}));
</script>

<div class="circle" role="group" aria-label={label}>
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
</div>

<style>
	.circle {
		position: relative;
		width: 15rem;
		max-width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: radial-gradient(
			circle,
			transparent 0 52%,
			var(--rule) 52% calc(52% + 1px),
			transparent calc(52% + 1px)
		);
	}

	.note {
		position: absolute;
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		min-height: 0;
		padding: 0;
		border-radius: 50%;
		transform: translate(-50%, -50%);
		font-variant-numeric: lining-nums;
	}

	.note[aria-pressed='true'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}
</style>
