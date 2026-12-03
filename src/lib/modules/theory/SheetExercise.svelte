<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import { clipPlayer } from '#lib/audio/clip.svelte.ts';
	import { playSchedule } from '#lib/audio/engine.ts';
	import ExerciseFrame from '#lib/components/ExerciseFrame.svelte';
	import NoteInput from '#lib/components/NoteInput.svelte';
	import { chordSymbol } from '#lib/music/chords.ts';
	import { PROGRESSION_LABELS } from '#lib/music/progressions.ts';
	import { checkSheet, type Violation } from '#lib/music/voiceLeading.ts';
	import { voicingSpec } from '#lib/music/voicings.ts';
	import Score from '#lib/notation/Score.svelte';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { grandStaff, type SheetColumn, spellChord } from './display';
	import { voicingRuleIssues, writtenChordColumn } from './liveStaff';
	import type { SheetQuestion } from './questions';

	interface Props {
		question: SheetQuestion;
		liveRules?: boolean;
		onnext: () => void;
		/** Called once, when the answer is checked. */
		onresult?: (correct: boolean) => void;
	}

	let { question, liveRules = true, onnext, onresult }: Props = $props();

	let answers = $state<number[][]>([]);
	let checked = $state(false);
	let showModel = $state(false);
	const current = new SvelteSet<number>();

	const symbols = $derived(
		question.entries.map((entry) =>
			chordSymbol(entry.chord, settings.value.chordStyle, settings.noteNames)
		)
	);
	const position = $derived(answers.length);
	const done = $derived(position >= question.entries.length);
	const violations = $derived<Violation[]>(checked ? checkSheet(question.entries, answers) : []);
	const currentEntry = $derived(question.entries[position]);
	const currentSpec = $derived(
		currentEntry ? voicingSpec(currentEntry.chord, currentEntry.type) : null
	);

	const currentLh = $derived(currentSpec?.lh.length ?? 0);
	const ruleIssues = $derived(
		liveRules && !done
			? voicingRuleIssues(current, currentLh)
			: { flagged: new Set<number>(), messages: [] }
	);

	const columns = $derived<SheetColumn[]>(
		question.entries.map((entry, i) => {
			const answer = answers[i];
			const label = `${symbols[i] ?? ''} · ${entry.type}`;
			if (i === position && !answer && current.size > 0) {
				return writtenChordColumn(`a${i}`, entry.chord, current, {
					label,
					lhCount: current.size > currentLh ? currentLh : undefined,
					flagged: ruleIssues.flagged
				});
			}
			return answer
				? {
						id: `a${i}`,
						pitches: spellChord(entry.chord, answer),
						label,
						lhCount: voicingSpec(entry.chord, entry.type).lh.length
					}
				: { id: `a${i}`, pitches: [], label };
		})
	);
	const modelColumns = $derived<SheetColumn[]>(
		question.model.map((voicing, i) => ({
			id: `m${i}`,
			pitches: voicing.notes,
			label: symbols[i] ?? '',
			lhCount: voicing.lh.length
		}))
	);

	function confirm(): void {
		answers = [...answers, [...current].sort((a, b) => a - b)];
		current.clear();
	}

	function undo(): void {
		answers = answers.slice(0, -1);
		checked = false;
	}

	const clip = clipPlayer();
	const play = (sheet: readonly (readonly number[])[]): Promise<void> =>
		clip.play(() => playSchedule(sheet.map((midis, i) => ({ midis, at: i * 1.6, duration: 1.5 }))));

	let reported = false;

	function check(): void {
		checked = true;
		// Undo can reopen a checked sheet; only the first check counts towards progress.
		if (reported) return;
		reported = true;
		onresult?.(checkSheet(question.entries, answers).length === 0);
	}
</script>

<ExerciseFrame>
	{#snippet prompt()}
		<p>{m.sheet_prompt({ progression: PROGRESSION_LABELS[question.progression.kind] })}</p>
	{/snippet}

	{#snippet stage()}
		{#if checked && showModel}
			<Score score={grandStaff(modelColumns)} preferredPerLine={4} label={m.sheet_model_label()} />
		{:else}
			<Score score={grandStaff(columns)} preferredPerLine={4} label={m.sheet_score_label()} />
		{/if}
	{/snippet}

	{#snippet answer()}
		<p class="label position">
			{#if !done && currentEntry && currentSpec}
				{m.sheet_position({
					position: position + 1,
					total: question.entries.length,
					symbol: symbols[position] ?? '',
					type: currentEntry.type
				})}
				{currentSpec.lh.join(' ')} / {currentSpec.rh.join(' ').replace('sharp9', '♯9')}
			{/if}
		</p>
		<NoteInput selected={current} low={40} high={84} maxNotes={5} disabled={done} />
	{/snippet}

	{#snippet actions()}
		{#if !done}
			<button type="button" class="primary" disabled={current.size !== 5} onclick={confirm}>
				{m.sheet_write_chord()}
			</button>
			<button type="button" disabled={position === 0} onclick={undo}>{m.sheet_undo()}</button>
		{:else}
			{#if !checked}
				<button type="button" class="primary" onclick={check}>{m.sheet_check()}</button>
				<button type="button" onclick={undo}>{m.sheet_undo()}</button>
			{:else}
				<button type="button" class="primary" onclick={onnext}>{m.sheet_next()}</button>
				<button type="button" onclick={() => (showModel = !showModel)}>
					{showModel ? m.sheet_hide_model() : m.sheet_show_model()}
				</button>
			{/if}
			<button type="button" disabled={clip.playing} onclick={() => void play(answers)}>
				{m.sheet_play_yours()}
			</button>
			<button
				type="button"
				disabled={clip.playing}
				onclick={() => void play(question.model.map((v) => v.midis))}
			>
				{m.sheet_play_model()}
			</button>
		{/if}
	{/snippet}

	{#snippet feedback()}
		{#if !done}
			{#each ruleIssues.messages as message (message)}<p class="bad">{message}</p>{/each}
		{:else if checked}
			{#if violations.length === 0}
				<p class="good">{m.sheet_clean()}</p>
			{:else}
				<ul class="violations">
					{#each violations as violation, i (i)}
						<li class="bad">
							{m.sheet_violation({
								position: violation.chordIndex + 1,
								symbol: symbols[violation.chordIndex] ?? '',
								message: violation.message
							})}
						</li>
					{/each}
				</ul>
			{/if}
		{/if}
	{/snippet}
</ExerciseFrame>

<style>
	.position {
		margin: 0;
		min-height: calc(var(--step--1) * var(--leading));
	}

	.violations {
		margin: 0;
		padding-left: var(--space-4);
	}
</style>
