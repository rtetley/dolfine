<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { playArpeggio } from '#lib/audio/engine.ts';
	import NoteInput from '#lib/components/NoteInput.svelte';
	import { noteName, toMidi } from '#lib/music/pitch.ts';
	import { type ModeId, modeLabel, PARENT_NAMES } from '#lib/music/scales.ts';
	import Score from '#lib/notation/Score.svelte';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { scaleScore } from './display';
	import { writtenScaleScore } from './liveStaff';
	import ModeAnswer from './ModeAnswer.svelte';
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

{#if question.kind === 'name-mode'}
	<p class="prompt">{m.name_mode_prompt()}</p>
	<Score score={scaleScore(question.notes)} label={m.scale_to_name_label()} />
	<div class="actions">
		<button type="button" disabled={clip.playing} onclick={() => void hear()}>
			{m.action_hear_it()}
		</button>
	</div>
	<ModeAnswer
		options={question.options}
		{format}
		value={mode}
		correct={question.mode}
		{revealed}
		onchange={(m: ModeId) => (mode = m)}
	/>
{:else}
	<p class="prompt">
		{m.write_mode_prompt_start()}
		<strong>{noteName(question.modeRoot, names)} {modeLabel(question.mode, language)}</strong>
		{m.write_mode_prompt_end({ root: noteName(question.modeRoot, names) })}
	</p>
	<Score
		score={writtenScaleScore(question, written, revealed ? scaleCheck?.notes : undefined)}
		label={m.your_scale_label()}
	/>
	{#if !revealed && written.size === 0}<p class="hint">{m.write_hint()}</p>{/if}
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

<ParentAnswer
	root={parentAnswer.root}
	parent={parentAnswer.parent}
	parents={question.parents}
	disabled={revealed}
	onchange={(value: ParentChoice) => (parentAnswer = value)}
/>

<div class="actions">
	{#if !revealed}
		<button type="button" class="primary" disabled={!ready} onclick={check}>
			{m.action_check()}
		</button>
	{:else}
		<button type="button" class="primary" onclick={onnext}>{m.action_next_question()}</button>
		<button type="button" disabled={clip.playing} onclick={() => void hear()}>
			{m.hear_the_scale()}
		</button>
	{/if}
</div>

{#if revealed}
	<div class="feedback">
		{#if question.kind === 'write-mode'}
			<p class={scaleCheck?.ok ? 'good' : 'bad'}>
				{scaleCheck?.ok ? m.scale_right() : m.scale_wrong()}
			</p>
			{#if !scaleCheck?.ok}<Score
					score={scaleScore(withOctave(question.notes))}
					label={m.correct_scale_label()}
				/>{/if}
		{/if}
		<p class={parentOk ? 'good' : 'bad'}>
			{(parentOk ? m.parent_right : m.parent_answer)({
				name: `${noteName(expectedParent.root, names)} ${PARENT_NAMES[expectedParent.parent][language]}`,
				degree: question.mode.split(':')[1] ?? ''
			})}
		</p>
	</div>
{/if}

<style>
	.hint {
		margin: 0;
		color: var(--ink-soft);
		font-style: italic;
	}

	.prompt {
		font-size: var(--step-1);
	}

	.feedback {
		border-top: 1px solid var(--rule);
		padding-top: var(--space-2);
	}
</style>
