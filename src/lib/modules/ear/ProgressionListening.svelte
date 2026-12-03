<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { onMount } from 'svelte';
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { playSchedule } from '#lib/audio/engine.ts';
	import ExerciseFrame from '#lib/components/ExerciseFrame.svelte';
	import { PROGRESSION_LABELS } from '#lib/music/progressions.ts';
	import type { ProgressionEarQuestion } from './questions';

	interface Props {
		question: ProgressionEarQuestion;
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, onnext, onresult }: Props = $props();

	let answers = $state<(string | null)[]>([]);
	let revealed = $state(false);

	const complete = $derived(question.answers.every((_, i) => answers[i]));
	const score = $derived(question.answers.filter((answer, i) => answers[i] === answer).length);

	const clip = clipPlayer();
	const play = (): Promise<void> =>
		clip.play(() =>
			playSchedule([
				{ midis: question.tonic, at: 0, duration: 1.4 },
				...question.voicings.map((midis, i) => ({ midis, at: 2.2 + i * 1.6, duration: 1.5 }))
			])
		);

	onMount(() => void play());

	function check(): void {
		revealed = true;
		onresult?.(score === question.answers.length);
	}
</script>

<ExerciseFrame>
	{#snippet prompt()}
		<p>
			{m.progression_prompt({ count: question.progression.chords.length })}
			{question.ask === 'degrees' ? m.progression_ask_degrees() : m.progression_ask_symbols()}
		</p>
	{/snippet}

	{#snippet answer()}
		<ol class="slots">
			{#each question.answers as answer, i (i)}
				<li>
					<span class="label">{m.progression_slot({ position: i + 1 })}</span>
					<select
						value={answers[i] ?? ''}
						disabled={revealed}
						onchange={(e) => (answers[i] = e.currentTarget.value)}
					>
						<option value="" disabled>…</option>
						{#each question.options as option (option)}<option value={option}>
								{option}
							</option>{/each}
					</select>
					<span
						class={revealed ? (answers[i] === answer ? 'good' : 'bad') : 'concealed'}
						aria-hidden={!revealed}
					>
						{answer}
					</span>
				</li>
			{/each}
		</ol>
	{/snippet}

	{#snippet actions()}
		{#if !revealed}
			<button type="button" class="primary" disabled={!complete} onclick={check}>
				{m.action_check()}
			</button>
		{:else}
			<button type="button" class="primary" onclick={onnext}>{m.action_next()}</button>
		{/if}
		<button type="button" disabled={clip.playing} onclick={() => void play()}>
			{m.action_replay()}
		</button>
	{/snippet}

	{#snippet feedback()}
		{#if revealed}
			<p>
				{m.progression_score({
					score,
					total: question.answers.length,
					progression: PROGRESSION_LABELS[question.progression.kind]
				})}
			</p>
		{/if}
	{/snippet}
</ExerciseFrame>

<style>
	.slots {
		list-style: none;
		padding: 0;
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(10rem, 1fr));
		gap: var(--space-3);
	}

	.slots li {
		display: grid;
		gap: var(--space-1);
	}

	.concealed {
		visibility: hidden;
	}
</style>
