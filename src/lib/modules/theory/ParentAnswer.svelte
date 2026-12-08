<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import CircleOfFifths from '#lib/components/CircleOfFifths.svelte';
	import { PARENT_NAMES, type ParentScale } from '#lib/music/scales.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import type { ParentChoice } from './questions';

	interface Props {
		root: number | null;
		parent: ParentScale | null;
		/** The parent scales taught so far. With only one, it is shown rather than asked. */
		parents: readonly ParentScale[];
		disabled: boolean;
		onchange: (value: ParentChoice) => void;
	}

	let { root, parent, parents, disabled, onchange }: Props = $props();

	const only = $derived(parents.length === 1 ? parents[0] : undefined);
</script>

<fieldset class="parent">
	<legend class="label">{m.parent_scale_label()}</legend>
	<CircleOfFifths
		value={root}
		label={m.parent_root_label()}
		{disabled}
		onchange={(value: number | null) => onchange({ root: value, parent })}
	>
		{#snippet center()}
			<div class="scales" role="group" aria-label={m.parent_scale_select_label()}>
				{#if only}
					<span class="only">{PARENT_NAMES[only][settings.modeLanguage]}</span>
				{:else}
					{#each parents as scale (scale)}
						<button
							type="button"
							aria-pressed={parent === scale}
							{disabled}
							onclick={() => onchange({ root, parent: parent === scale ? null : scale })}
						>
							{PARENT_NAMES[scale][settings.modeLanguage]}
						</button>
					{/each}
				{/if}
			</div>
		{/snippet}
	</CircleOfFifths>
</fieldset>

<style>
	.parent {
		border: none;
		padding: 0;
		margin: 0;
	}

	legend {
		margin-bottom: var(--space-1);
	}

	.scales {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		align-items: stretch;
		text-align: center;
	}

	.scales button {
		min-height: 0;
		padding: 0.15rem var(--space-2);
		font-size: var(--step--1);
		line-height: 1.2;
	}

	.scales button[aria-pressed='true'] {
		background: var(--ink);
		border-color: var(--ink);
		color: var(--paper);
	}

	.only {
		font-style: italic;
	}
</style>
