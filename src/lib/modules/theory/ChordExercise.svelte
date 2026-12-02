<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { playNotes } from '#lib/audio/engine.ts';
	import ChoiceGrid from '#lib/components/ChoiceGrid.svelte';
	import NoteInput from '#lib/components/NoteInput.svelte';
	import { chordSuffix, chordSymbol, formatSuffix } from '#lib/music/chords.ts';
	import { noteName, toMidi } from '#lib/music/pitch.ts';
	import { MODES, modeInfo, PARENT_NAMES, ROMAN } from '#lib/music/scales.ts';
	import { checkVoicing } from '#lib/music/voiceLeading.ts';
	import { defaultVoicing, voicingSpec } from '#lib/music/voicings.ts';
	import Score from '#lib/notation/Score.svelte';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { closeChord, grandStaff, spellChord } from './display';
	import { voicingRuleIssues, writtenChordColumn } from './liveStaff';
	import { checkBuiltChord, type ChordQuestion } from './questions';

	interface Props {
		question: ChordQuestion;
		format: 'choice' | 'naming';
		liveRules?: boolean;
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, format, liveRules = true, onnext, onresult }: Props = $props();

	let chosen = $state<string | null>(null);
	let namedSuffix = $state<string | null>(null);
	let revealed = $state(false);
	const entered = new SvelteSet<number>();

	const style = $derived(settings.value.chordStyle);
	const names = $derived(settings.noteNames);
	const correctSymbol = $derived(chordSymbol(question.chord));
	const displaySymbol = $derived(chordSymbol(question.chord, style, names));
	const model = $derived(defaultVoicing(question.chord, question.type));
	const spec = $derived(voicingSpec(question.chord, question.type));
	const suffixes = $derived([
		...new Set(MODES.map((m) => chordSuffix({ mode: m.id, tensions: question.chord.tensions })))
	]);
	const degree = $derived(Number(question.chord.mode.split(':')[1]));

	const buildCheck = $derived(
		question.kind === 'build-chord' ? checkBuiltChord(question.chord, [...entered]) : null
	);
	const voicingIssues = $derived(
		question.kind === 'voice-chord'
			? checkVoicing({ chord: question.chord, type: question.type }, [...entered])
			: []
	);
	const nameOk = $derived(
		format === 'choice' ? chosen === correctSymbol : namedSuffix === chordSuffix(question.chord)
	);
	const correct = $derived(
		question.kind === 'name-chord'
			? nameOk
			: question.kind === 'build-chord'
				? (buildCheck?.ok ?? false)
				: voicingIssues.length === 0
	);
	const ready = $derived(
		question.kind === 'name-chord'
			? format === 'choice'
				? chosen !== null
				: namedSuffix !== null
			: entered.size > 0
	);
	const marks = $derived(
		new Map(
			revealed && buildCheck
				? buildCheck.notes.map((n) => [n.midi, n.ok ? 'good' : 'bad'] as const)
				: []
		)
	);
	const close = $derived(closeChord(question.chord));
	const answerMidis = $derived(question.kind === 'voice-chord' ? model.midis : close.map(toMidi));
	const parent = $derived(modeInfo(question.chord.mode).parent);
	const handSplit = $derived(question.kind === 'voice-chord' ? spec.lh.length : undefined);
	const ruleIssues = $derived(
		liveRules ? voicingRuleIssues(entered, handSplit) : { flagged: new Set<number>(), messages: [] }
	);
	const liveScore = $derived(
		grandStaff([
			writtenChordColumn('live', question.chord, entered, {
				lhCount: entered.size > (handSplit ?? 0) ? handSplit : undefined,
				flagged: ruleIssues.flagged
			})
		])
	);

	const clip = clipPlayer();
	const play = (midis: readonly number[]): Promise<void> =>
		clip.play(() => {
			playNotes(midis, 1.6);
			return 1.6;
		});

	function check(): void {
		revealed = true;
		onresult?.(correct);
	}
</script>

{#if question.kind === 'name-chord'}
	<p class="prompt">
		{m.name_chord_prompt_start()} <strong>{ROMAN[degree - 1]}</strong>
		{m.name_chord_prompt_of()}
		<strong>
			{noteName(question.parentRoot, names)}
			{PARENT_NAMES[parent][settings.modeLanguage]}
		</strong>{m.name_chord_prompt_end()}
	</p>
	{#if format === 'choice'}
		<ChoiceGrid
			choices={question.options.map((id) => ({ id, label: id }))}
			selected={chosen}
			correctId={correctSymbol}
			{revealed}
			onchoose={(id: string) => (chosen = id)}
		/>
	{:else}
		<label class="field">
			<span class="label">{m.chord_on_root({ root: noteName(question.chord.root, names) })}</span>
			<select
				value={namedSuffix ?? ''}
				disabled={revealed}
				onchange={(e) => (namedSuffix = e.currentTarget.value)}
			>
				<option value="" disabled>{m.quality_placeholder()}</option>
				{#each suffixes as suffix (suffix)}
					<option value={suffix}>
						{noteName(question.chord.root, names)}{formatSuffix(suffix, style)}
					</option>
				{/each}
			</select>
		</label>
	{/if}
{:else if question.kind === 'build-chord'}
	<p class="prompt">
		{m.build_chord_prompt_start()}
		<strong>{displaySymbol}</strong>{m.build_chord_prompt_end()}
	</p>
	{#if !revealed}{@render live()}{/if}
	<NoteInput
		selected={entered}
		low={48}
		high={84}
		marked={marks}
		disabled={revealed}
		maxNotes={8}
	/>
{:else}
	<p class="prompt">
		{m.voice_chord_prompt_start()} <strong>{displaySymbol}</strong>
		{m.voice_chord_prompt_as_type()} <strong>{question.type}</strong>:
		{spec.lh.join(' ')} / {spec.rh.join(' ').replace('sharp9', '♯9')}{spec.alternative
			? m.voice_chord_alternative()
			: ''}.
	</p>
	{#if !revealed}{@render live()}{/if}
	<NoteInput selected={entered} low={40} high={84} disabled={revealed} maxNotes={5} />
{/if}

<div class="actions">
	{#if !revealed}
		<button type="button" class="primary" disabled={!ready} onclick={check}>
			{m.action_check()}
		</button>
	{:else}
		<button type="button" class="primary" onclick={onnext}>{m.action_next_question()}</button>
		<button type="button" disabled={clip.playing} onclick={() => void play(answerMidis)}>
			{m.hear_the_answer()}
		</button>
		{#if entered.size > 0}<button
				type="button"
				disabled={clip.playing}
				onclick={() => void play([...entered])}
			>
				{m.hear_yours()}
			</button>{/if}
	{/if}
</div>

{#if revealed}
	<div class="feedback">
		<p class={correct ? 'good' : 'bad'}>
			{correct ? m.feedback_right() : m.chord_answer({ symbol: displaySymbol })}
		</p>
		{#each voicingIssues as issue, i (i)}<p class="bad">{issue.message}</p>{/each}
		{#if question.kind !== 'name-chord'}
			<Score
				score={grandStaff([
					...(entered.size > 0
						? [
								{
									id: 'yours',
									pitches: spellChord(question.chord, [...entered]),
									label: m.score_tag_yours()
								}
							]
						: []),
					question.kind === 'voice-chord'
						? {
								id: 'model',
								pitches: model.notes,
								label: m.score_tag_model(),
								lhCount: model.lh.length
							}
						: { id: 'model', pitches: close, label: m.score_tag_answer() }
				])}
				label={m.chord_and_model_label()}
			/>
		{/if}
	</div>
{/if}

{#snippet live()}
	<div class="live">
		<Score score={liveScore} preferredPerLine={1} label={m.your_chord_label()} />
		{#if entered.size === 0}
			<p class="hint">{m.write_hint()}</p>
		{:else}
			{#each ruleIssues.messages as message (message)}<p class="bad">{message}</p>{/each}
		{/if}
	</div>
{/snippet}

<style>
	.live {
		max-width: 22rem;
	}

	.live p {
		margin: 0;
	}

	.hint {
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
