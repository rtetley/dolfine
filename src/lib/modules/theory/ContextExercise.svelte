<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import ExerciseFrame from '#lib/components/ExerciseFrame.svelte';
	import { chordSymbol } from '#lib/music/chords.ts';
	import { PROGRESSION_LABELS } from '#lib/music/progressions.ts';
	import type { ModeId } from '#lib/music/scales.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import ModeAnswer from './ModeAnswer.svelte';
	import { modeVerdict } from './verdicts';
	import type { ContextQuestion } from './questions';

	interface Props {
		question: ContextQuestion;
		format: 'choice' | 'naming';
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, format, onnext, onresult }: Props = $props();

	let mode = $state<ModeId | null>(null);
	let revealed = $state(false);

	const target = $derived(question.progression.chords[question.index]);

	function check(): void {
		revealed = true;
		onresult?.(mode !== null && mode === target?.mode);
	}
</script>

<ExerciseFrame>
	{#snippet prompt()}
		<p>{m.context_prompt({ progression: PROGRESSION_LABELS[question.progression.kind] })}</p>
	{/snippet}

	{#snippet stage()}
		<ol class="grid" aria-label={m.chord_grid_label()}>
			{#each question.progression.chords as chord, i (i)}
				<li class:target={i === question.index}>
					<span class="symbol">
						{chordSymbol(chord, settings.value.chordStyle, settings.noteNames)}
					</span>
					<span class="roman" class:concealed={!revealed} aria-hidden={!revealed}>
						{chord.roman}
					</span>
				</li>
			{/each}
		</ol>
	{/snippet}

	{#snippet answer()}
		{#if target}
			<ModeAnswer
				options={question.options}
				{format}
				value={mode}
				correct={target.mode}
				{revealed}
				onchange={(m: ModeId) => (mode = m)}
			/>
		{/if}
	{/snippet}

	{#snippet actions()}
		{#if !revealed}
			<button type="button" class="primary" disabled={mode === null} onclick={check}>
				{m.action_check()}
			</button>
		{:else}
			<button type="button" class="primary" onclick={onnext}>{m.action_next_question()}</button>
		{/if}
	{/snippet}

	{#snippet feedback()}
		{#if revealed && target}
			<p class={mode === target.mode ? 'good' : 'bad'}>
				{modeVerdict(mode, target.mode, settings.modeLanguage)}
			</p>
		{/if}
	{/snippet}
</ExerciseFrame>

<style>
	.grid {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(7rem, 1fr));
		border-left: 1px solid var(--ink-soft);
	}

	.grid li {
		display: grid;
		gap: var(--space-1);
		padding: var(--space-3) var(--space-4);
		border-right: 1px solid var(--ink-soft);
		border-top: 1px solid var(--rule);
		border-bottom: 1px solid var(--rule);
	}

	.grid li.target {
		background: var(--accent-soft);
	}

	.symbol {
		font-size: var(--step-1);
	}

	.roman {
		font-size: var(--step--1);
		color: var(--ink-soft);
	}

	.concealed {
		visibility: hidden;
	}
</style>
