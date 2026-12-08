<script lang="ts">
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { m } from '#lib/i18n.ts';
	import { onMount } from 'svelte';
	import { noteName, pitchClassOf } from '#lib/music/pitch.ts';
	import {
		type ModeId,
		modeInfo,
		modeLabel,
		PARENT_NAMES,
		parentRootOf
	} from '#lib/music/scales.ts';
	import ExerciseFrame from '#lib/components/ExerciseFrame.svelte';
	import ModeAnswer from '#lib/modules/theory/ModeAnswer.svelte';
	import { modeVerdict } from '#lib/modules/theory/verdicts.ts';
	import ParentAnswer from '#lib/modules/theory/ParentAnswer.svelte';
	import { settings } from '#lib/state/settings.svelte.ts';
	import type { ParentChoice } from '#lib/modules/theory/questions.ts';
	import { type AnswerSound, answerSound, questionSound } from './answerSound';
	import { scheduleSounds } from './playback';
	import type { ModeEarQuestion } from './questions';

	interface Props {
		question: ModeEarQuestion;
		format: 'choice' | 'naming' | 'play';
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, format, onnext, onresult }: Props = $props();

	let mode = $state<ModeId | null>(null);
	let parent = $state<ParentChoice>({ root: null, parent: null });
	let revealed = $state(false);

	const rootLabel = $derived(noteName(question.rootName, settings.noteNames));
	const expectedParent = $derived(parentRootOf(question.mode, question.rootName));
	const chosenParent = $derived(
		question.parents.length === 1 ? (question.parents[0] ?? null) : parent.parent
	);
	const parentOk = $derived(
		chosenParent === modeInfo(question.mode).parent && parent.root === pitchClassOf(expectedParent)
	);

	const clip = clipPlayer();
	const play = (): Promise<void> => clip.play(() => scheduleSounds(questionSound(question)));
	const playAnswer = (...sounds: (AnswerSound | null)[]): Promise<void> =>
		clip.play(() => scheduleSounds(...sounds));
	const chosenSound = $derived(mode === null ? null : answerSound(question, mode));
	const answerFormat = $derived(format === 'naming' ? 'naming' : 'choice');
	const wrongMode = $derived(mode !== null && mode !== question.mode);

	onMount(() => void play());

	function check(): void {
		revealed = true;
		onresult?.(mode === question.mode && parentOk);
	}
</script>

<ExerciseFrame>
	{#snippet prompt()}
		<p>
			{question.cue === 'named'
				? m.mode_listening_prompt_named({ root: rootLabel })
				: m.mode_listening_prompt_reference()}
		</p>
	{/snippet}

	{#snippet answer()}
		<ModeAnswer
			options={question.options}
			format={answerFormat}
			value={mode}
			correct={question.mode}
			{revealed}
			onchange={(m: ModeId) => (mode = m)}
		/>
	{/snippet}

	{#snippet aside()}
		<ParentAnswer
			root={parent.root}
			parent={parent.parent}
			parents={question.parents}
			disabled={revealed}
			onchange={(value: ParentChoice) => (parent = value)}
		/>
	{/snippet}

	{#snippet actions()}
		{#if !revealed}
			<button type="button" class="primary" disabled={mode === null} onclick={check}>
				{m.action_check()}
			</button>
			<button type="button" disabled={clip.playing} onclick={() => void play()}>
				{m.action_replay()}
			</button>
		{:else}
			<button type="button" class="primary" onclick={onnext}>{m.action_next()}</button>
			{#if wrongMode && mode && chosenSound}
				<button type="button" disabled={clip.playing} onclick={() => void playAnswer(chosenSound)}>
					{m.hear_your_answer({ answer: modeLabel(mode, settings.modeLanguage) })}
				</button>
				<button type="button" disabled={clip.playing} onclick={() => void play()}>
					{m.hear_right_answer({ answer: modeLabel(question.mode, settings.modeLanguage) })}
				</button>
				<button
					type="button"
					disabled={clip.playing}
					onclick={() => void playAnswer(chosenSound, questionSound(question))}
				>
					{m.yours_then_real()}
				</button>
			{:else}
				<button type="button" disabled={clip.playing} onclick={() => void play()}>
					{m.action_replay()}
				</button>
			{/if}
		{/if}
	{/snippet}

	{#snippet feedback()}
		{#if revealed}
			{#if answerFormat === 'naming'}
				<p class={mode === question.mode ? 'good' : 'bad'}>
					{modeVerdict(mode, question.mode, settings.modeLanguage)}
				</p>
			{/if}
			{#if question.cue === 'reference'}<p>{m.mode_root_reveal({ root: rootLabel })}</p>{/if}
			<p class={parentOk ? 'good' : 'bad'}>
				{m.parent_scale_reveal({
					name: `${noteName(expectedParent, settings.noteNames)} ${PARENT_NAMES[modeInfo(question.mode).parent][settings.modeLanguage]}`
				})}
			</p>
		{/if}
	{/snippet}
</ExerciseFrame>
