<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { ALL_ROOTS, noteName, pitchClassOf } from '#lib/music/pitch.ts';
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
	<select
		aria-label={m.parent_root_label()}
		value={root ?? ''}
		{disabled}
		onchange={(e) => onchange({ root: Number(e.currentTarget.value), parent })}
	>
		<option value="" disabled>{m.parent_root_placeholder()}</option>
		{#each ALL_ROOTS as name (pitchClassOf(name))}
			<option value={pitchClassOf(name)}>{noteName(name, settings.noteNames)}</option>
		{/each}
	</select>
	{#if only}
		<span class="only">{PARENT_NAMES[only][settings.modeLanguage]}</span>
	{:else}
		<select
			aria-label={m.parent_scale_select_label()}
			value={parent ?? ''}
			{disabled}
			onchange={(e) => onchange({ root, parent: e.currentTarget.value as ParentScale })}
		>
			<option value="" disabled>{m.parent_scale_placeholder()}</option>
			{#each parents as scale (scale)}
				<option value={scale}>{PARENT_NAMES[scale][settings.modeLanguage]}</option>
			{/each}
		</select>
	{/if}
</fieldset>

<style>
	.parent {
		border: none;
		padding: 0;
		margin: var(--space-4) 0 0;
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
		align-items: center;
	}

	legend {
		margin-bottom: var(--space-1);
	}
</style>
