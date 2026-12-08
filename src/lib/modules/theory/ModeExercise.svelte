<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { playArpeggio } from '#lib/audio/engine.ts';
	import ExerciseFrame from '#lib/components/ExerciseFrame.svelte';
	import NoteInput from '#lib/components/NoteInput.svelte';
	import { noteName, toMidi } from '#lib/music/pitch.ts';
	import { type ModeId, modeLabel, PARENT_NAMES } from '#lib/music/scales.ts';
	import Score from '#lib/notation/Score.svelte';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { scaleScore } from './display';
	import { writtenScaleScore } from './liveStaff';
	import ModeAnswer from './ModeAnswer.svelte';
	import { modeVerdict } from './verdicts';
	import ParentAnswer from './ParentAnswer.svelte';
	import {
		checkParentAnswer,
		checkWrittenScale,
		type ModeQuestion,
		type ParentChoice,
		parentOf,
		withOctave
	} from './questions';

	interface Props {
		question: ModeQuestion;
		format: 'choice' | 'naming';
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, format, onnext, onresult }: Props = $props();

	let mode = $state<ModeId | null>(null);
	let parentAnswer = $state<ParentChoice>({
		root: null,
		parent: null
	});
	let revealed = $state(false);
	const written = new SvelteSet<number>();

	const names = $derived(settings.noteNames);
	const language = $derived(settings.modeLanguage);
	const expectedParent = $derived(parentOf(question.mode, question.modeRoot));
	const chosenParent = $derived(
		question.parents.length === 1 ? (question.parents[0] ?? null) : parentAnswer.parent
	);
	const scaleCheck = $derived(
		question.kind === 'write-mode' ? checkWrittenScale(question, [...written]) : null
	);
	const parentOk = $derived(
		parentAnswer.root !== null &&
			chosenParent !== null &&
			checkParentAnswer(question, chosenParent, parentAnswer.root)
	);
	const marks = $derived(
		new Map(
			revealed && scaleCheck
				? scaleCheck.notes.map((n) => [n.midi, n.ok ? 'good' : 'bad'] as const)
				: []
		)
	);
	const ready = $derived(
		parentAnswer.root !== null &&
			chosenParent !== null &&
			(question.kind === 'write-mode' ? written.size > 0 : mode !== null)
	);

	const clip = clipPlayer();
	const hear = (): Promise<void> =>
		clip.play(() => playArpeggio(withOctave(question.notes).map(toMidi), 0.3, 0.6));

	function check(): void {
		revealed = true;
		onresult?.(
			(question.kind === 'write-mode' ? (scaleCheck?.ok ?? false) : mode === question.mode) &&
				parentOk
		);
	}
</script>

<ExerciseFrame>
	{#snippet prompt()}
		{#if question.kind === 'name-mode'}
			<p>{m.name_mode_prompt()}</p>
		{:else}
			<p>
				{m.write_mode_prompt_start()}
				<strong>{noteName(question.modeRoot, names)} {modeLabel(question.mode, language)}</strong>
				{m.write_mode_prompt_end({ root: noteName(question.modeRoot, names) })}
			</p>
		{/if}
	{/snippet}

	{#snippet stage()}
		{#if question.kind === 'name-mode'}
			<Score score={scaleScore(question.notes)} label={m.scale_to_name_label()} />
		{:else}
			<!-- Side by side where there is room, so the model's staff costs no extra height. -->
			<div class="scales">
				<Score
					score={writtenScaleScore(question, written, revealed ? scaleCheck?.notes : undefined)}
					label={m.your_scale_label()}
				/>
				<Score
					score={scaleScore(withOctave(question.notes))}
					label={m.correct_scale_label()}
					hidden={!revealed || (scaleCheck?.ok ?? false)}
				/>
			</div>
		{/if}
	{/snippet}

	{#snippet answer()}
		{#if question.kind === 'name-mode'}
			<ModeAnswer
				options={question.options}
				{format}
				value={mode}
				correct={question.mode}
				{revealed}
				onchange={(m: ModeId) => (mode = m)}
			/>
		{:else}
			<NoteInput
				selected={written}
				low={55}
				high={84}
				marked={marks}
				disabled={revealed}
				maxNotes={8}
				arpeggiate
			/>
		{/if}
	{/snippet}

	{#snippet aside()}
		<ParentAnswer
			root={parentAnswer.root}
			parent={parentAnswer.parent}
			parents={question.parents}
			disabled={revealed}
			onchange={(value: ParentChoice) => (parentAnswer = value)}
		/>
	{/snippet}

	{#snippet actions()}
		{#if !revealed}
			<button type="button" class="primary" disabled={!ready} onclick={check}>
				{m.action_check()}
			</button>
			{#if question.kind === 'name-mode'}
				<button type="button" disabled={clip.playing} onclick={() => void hear()}>
					{m.action_hear_it()}
				</button>
			{/if}
		{:else}
			<button type="button" class="primary" onclick={onnext}>{m.action_next_question()}</button>
			<button type="button" disabled={clip.playing} onclick={() => void hear()}>
				{m.hear_the_scale()}
			</button>
		{/if}
	{/snippet}

	{#snippet feedback()}
		{#if !revealed}
			{#if question.kind === 'write-mode' && written.size === 0}
				<p class="hint">{m.write_hint()}</p>
			{/if}
		{:else}
			{#if question.kind === 'write-mode'}
				<p class={scaleCheck?.ok ? 'good' : 'bad'}>
					{scaleCheck?.ok ? m.scale_right() : m.scale_wrong()}
				</p>
			{:else if format === 'naming'}
				<p class={mode === question.mode ? 'good' : 'bad'}>
					{modeVerdict(mode, question.mode, language)}
				</p>
			{/if}
			<p class={parentOk ? 'good' : 'bad'}>
				{(parentOk ? m.parent_right : m.parent_answer)({
					name: `${noteName(expectedParent.root, names)} ${PARENT_NAMES[expectedParent.parent][language]}`,
					degree: question.mode.split(':')[1] ?? ''
				})}
			</p>
		{/if}
	{/snippet}
</ExerciseFrame>

<style>
	.scales {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(24rem, 100%), 1fr));
		gap: var(--space-3);
	}
</style>
