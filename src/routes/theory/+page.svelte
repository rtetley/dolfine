<script lang="ts">
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import GuideText from '#lib/components/GuideText.svelte';
	import ModuleIntro from '#lib/components/ModuleIntro.svelte';
	import ProgressPanel from '#lib/components/ProgressPanel.svelte';
	import StageMap from '#lib/components/StageMap.svelte';
	import { m } from '#lib/i18n.ts';
	import MidiStatus from '#lib/components/MidiStatus.svelte';
	import { THEORY_GUIDES } from '#lib/content/guides.ts';
	import type { Level } from '#lib/music/levels.ts';
	import { newSeed } from '#lib/music/random.ts';
	import {
		answerFormatFor,
		createQuestion,
		THEORY_DEFAULTS,
		THEORY_EXERCISE_LABELS,
		type TheoryExercise,
		type TheoryPrefs,
		type TheoryQuestion
	} from '#lib/modules/theory/questions.ts';
	import { findDrill, openDrill, THEORY_CURRICULUM } from '#lib/progress/curriculum.ts';
	import {
		continueStore,
		loadModulePrefs,
		saveModulePrefs
	} from '#lib/state/modulePrefs.svelte.ts';
	import { onResume } from '#lib/state/resume.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	const stored = loadModulePrefs('theory', THEORY_DEFAULTS);
	let prefs = $state<TheoryPrefs>({
		...stored,
		...openDrill(THEORY_CURRICULUM, stored, progress.unlocked('theory'))
	});
	let question = $state<TheoryQuestion | null>(null);
	let questionKey = $state(0);

	const difficulty = $derived(
		findDrill(THEORY_CURRICULUM, prefs.level, prefs.exercise)?.difficulty ?? prefs.level
	);
	const questionPrefs = $derived({ ...prefs, level: difficulty });
	const format = $derived(answerFormatFor(questionPrefs));

	progress.clearEvents();

	const record = (correct: boolean): void => {
		progress.record('theory', prefs.level, prefs.exercise, correct);
	};

	function update(patch: Partial<TheoryPrefs>): void {
		prefs = { ...prefs, ...patch };
		saveModulePrefs('theory', prefs);
	}

	function next(): void {
		progress.clearEvents();
		question = createQuestion(questionPrefs, newSeed());
		questionKey++;
		continueStore.record({
			module: 'theory',
			summary: m.theory_summary({
				level: prefs.level,
				exercise: THEORY_EXERCISE_LABELS[prefs.exercise]
			})
		});
	}

	function pick(level: Level, exercise: TheoryExercise): void {
		update({ level, exercise });
		next();
	}

	// The exercise view loads after the page, which opens on the level map, and is fetched
	// straight away so that it never pops in under the student.
	const loadView = async () => {
		const [bar, notice, modes, context, sheet, chords] = await Promise.all([
			import('#lib/components/ExerciseProgress.svelte'),
			import('#lib/components/ProgressNotice.svelte'),
			import('#lib/modules/theory/ModeExercise.svelte'),
			import('#lib/modules/theory/ContextExercise.svelte'),
			import('#lib/modules/theory/SheetExercise.svelte'),
			import('#lib/modules/theory/ChordExercise.svelte')
		]);
		return {
			ExerciseProgress: bar.default,
			ProgressNotice: notice.default,
			ModeExercise: modes.default,
			ContextExercise: context.default,
			SheetExercise: sheet.default,
			ChordExercise: chords.default
		};
	};
	let pendingView: ReturnType<typeof loadView> | undefined;
	const exerciseView = () => (pendingView ??= loadView());
	onMount(() => void exerciseView());

	// Opened from Continue on the dashboard: go straight back to an exercise.
	onResume(() => next());
</script>

<svelte:head>
	<title>{m.page_title({ page: m.nav_theory() })}</title>
</svelte:head>

<div class="page" class:in-exercise={question}>
	<h1>{m.nav_theory()}</h1>

	{#if !question}
		<p class="lede">{m.theory_lede()}</p>
		<p class="lessons-link">
			<a href={resolve('/theory/lessons')}>{m.lessons_title()} →</a>
		</p>
		<ModuleIntro
			module="theory"
			tracks={['theory']}
			onplace={(level: Level) =>
				update({ ...openDrill(THEORY_CURRICULUM, { ...prefs, level }, level) })}
		/>
		<ProgressPanel track="theory" />
		<div class="actions">
			<MidiStatus />
		</div>
		<StageMap
			module="theory"
			curriculum={THEORY_CURRICULUM}
			labels={THEORY_EXERCISE_LABELS}
			onpick={pick}
		/>
		<details class="options">
			<summary>{m.options_label()}</summary>
			<section class="setup" aria-label={m.setup_label()}>
				<label class="field">
					<span class="label">{m.answer_format_label()}</span>
					<select
						value={prefs.answerFormat}
						onchange={(e) =>
							update({ answerFormat: e.currentTarget.value as TheoryPrefs['answerFormat'] })}
					>
						<option value="level">
							{format === 'choice'
								? m.answer_format_level_choice()
								: m.answer_format_level_naming()}
						</option>
						<option value="choice">{m.answer_format_choice()}</option>
						<option value="naming">{m.answer_format_naming()}</option>
					</select>
				</label>
				<label class="field">
					<span class="label">{m.voicing_type_label()}</span>
					<select
						value={prefs.voicingType}
						onchange={(e) =>
							update({ voicingType: e.currentTarget.value as TheoryPrefs['voicingType'] })}
					>
						<option value="alternate">{m.voicing_type_alternate()}</option>
						<option value="A">Type A · 1 7 / 3 5 9</option>
						<option value="B">Type B · 1 3 7 / 9 5</option>
					</select>
				</label>
				<label class="field inline">
					<input
						type="checkbox"
						checked={prefs.liveRules}
						onchange={(e) => update({ liveRules: e.currentTarget.checked })}
					/>
					<span>{m.live_rules_label()}</span>
				</label>
			</section>
		</details>
		<GuideText guide={THEORY_GUIDES.intro} open />
		<GuideText guide={THEORY_GUIDES.voicings} />
		<GuideText guide={THEORY_GUIDES.voiceLeading} />
	{:else}
		<p class="label">
			{m.level_heading({ level: prefs.level, detail: THEORY_EXERCISE_LABELS[prefs.exercise] })}
		</p>
		{#await exerciseView() then view}
			<view.ExerciseProgress
				track="theory"
				level={prefs.level}
				exercise={prefs.exercise}
				label={THEORY_EXERCISE_LABELS[prefs.exercise]}
				labels={THEORY_EXERCISE_LABELS}
				onexercise={(next: TheoryExercise) => pick(prefs.level, next)}
				onlevel={(level: Level) => pick(level, THEORY_CURRICULUM[level].drills[0].exercise)}
				onlevels={() => (question = null)}
			/>
			{#key questionKey}
				{#if question.kind === 'name-mode' || question.kind === 'write-mode'}
					<view.ModeExercise {question} {format} onnext={next} onresult={record} />
				{:else if question.kind === 'mode-in-context'}
					<view.ContextExercise {question} {format} onnext={next} onresult={record} />
				{:else if question.kind === 'voice-leading'}
					<view.SheetExercise
						{question}
						liveRules={prefs.liveRules}
						onnext={next}
						onresult={record}
					/>
				{:else if question.kind === 'name-chord' || question.kind === 'build-chord' || question.kind === 'voice-chord'}
					<view.ChordExercise
						{question}
						{format}
						liveRules={prefs.liveRules}
						onnext={next}
						onresult={record}
					/>
				{/if}
			{/key}
			<view.ProgressNotice
				track="theory"
				level={prefs.level}
				onlevel={(level: Level) => pick(level, THEORY_CURRICULUM[level].drills[0].exercise)}
			/>
		{/await}
		<div class="actions">
			<button type="button" onclick={() => (question = null)}>{m.action_back_to_levels()}</button>
		</div>
	{/if}
</div>

<style>
	.lessons-link {
		margin: 0 0 var(--space-4);
	}

	.options {
		margin: var(--space-5) 0;
		max-width: var(--measure);
	}

	.options summary {
		cursor: pointer;
		font-variant: small-caps;
		letter-spacing: 0.06em;
	}
</style>
