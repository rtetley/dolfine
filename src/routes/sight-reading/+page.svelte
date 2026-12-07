<script lang="ts">
	import { onMount } from 'svelte';
	import { m } from '#lib/i18n.ts';
	import { midi } from '#lib/midi/midi.svelte.ts';
	import { isTiered } from '#lib/music/intervalTiers.ts';
	import type { Level } from '#lib/music/levels.ts';
	import { readingContent, type SightReadingDrill } from '#lib/music/sightReadingLevels.ts';
	import { newSeed } from '#lib/music/random.ts';
	import {
		createExercise,
		exerciseSummary,
		type SightReadingExercise
	} from '#lib/modules/sight-reading/exercise.ts';
	import PerformanceRun from '#lib/modules/sight-reading/PerformanceRun.svelte';
	import PracticeRun from '#lib/modules/sight-reading/PracticeRun.svelte';
	import {
		type MenuScreen,
		SIGHT_READING_DEFAULTS,
		type SightReadingPrefs
	} from '#lib/modules/sight-reading/prefs.ts';
	import Menus from '#lib/modules/sight-reading/Menus.svelte';
	import Results from '#lib/modules/sight-reading/Results.svelte';
	import { type Performance, runPasses, scoreRun } from '#lib/modules/sight-reading/spoken.ts';
	import { openDrill, SIGHT_READING_CURRICULUM } from '#lib/progress/curriculum.ts';
	import { tierToPlay } from '#lib/progress/tiers.ts';
	import { trackOf } from '#lib/progress/ladder.ts';
	import {
		continueStore,
		loadModulePrefs,
		saveModulePrefs
	} from '#lib/state/modulePrefs.svelte.ts';
	import { onResume } from '#lib/state/resume.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { collection } from '#lib/state/collection.svelte.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { voiceProfile } from '#lib/state/voiceProfile.svelte.ts';

	type View = 'menu' | 'performance' | 'practice' | 'results' | 'stopped';
	type Run = 'performance' | 'practice';

	const stored = loadModulePrefs('sight-reading', SIGHT_READING_DEFAULTS);
	let prefs = $state<SightReadingPrefs>({
		...stored,
		...openDrill(SIGHT_READING_CURRICULUM, stored, progress.unlocked('sight-reading'))
	});
	let view = $state<View>('menu');
	let screen = $state<MenuScreen>('clef');
	/** Chill mode: read at any open level, with nothing graded or saved to the ladder. */
	let chill = $state(false);
	/** The interval tier the latest run opened, for the notice under the results. */
	let tierOpened = $state<number | null>(null);
	let exercise = $state<SightReadingExercise | null>(null);
	const NOTHING_PLAYED: Performance = { input: 'midi', notes: [] };
	let performance = $state<Performance>(NOTHING_PLAYED);
	let runKey = $state(0);
	let skipPreview = $state(false);

	function updatePrefs(patch: Partial<SightReadingPrefs>): void {
		prefs = { ...prefs, ...patch };
		saveModulePrefs('sight-reading', prefs);
	}

	const spoken = $derived(prefs.mode === 'performance' && prefs.input === 'voice');

	/** The interval tier to read on a level, and the highest open there. */
	function tierAt(level: Level): { tier: number; open: number } {
		const open = progress.tierOpen(level);
		const chosen = prefs.tiers[String(level)];
		return { tier: tierToPlay(open, typeof chosen === 'number' ? chosen : undefined), open };
	}

	const tier = $derived(tierAt(prefs.level));
	const tierPasses = $derived(
		trackOf(progress.state, 'sight-reading').tiers?.[prefs.level]?.passes ?? 0
	);

	function chooseTier(level: Level, next: number): void {
		updatePrefs({ tiers: { ...prefs.tiers, [level]: next } });
	}

	function backToMenu(): void {
		view = 'menu';
		screen = chill ? 'chill' : 'ladder';
	}

	function start(seed = newSeed()): void {
		progress.clearEvents();
		tierOpened = null;
		if (spoken && !chill && !voiceProfile.for(settings.noteNames)) {
			view = 'menu';
			screen = 'options';
			return;
		}
		// Chill mode never listens, so it never slows down for spoken names either.
		exercise = createExercise(chill ? { ...prefs, input: 'midi' } : prefs, seed, tier.tier);
		continueStore.record({
			module: 'sight-reading',
			summary: exerciseSummary(exercise, prefs, settings.noteNames)
		});
		run(prefs.mode === 'performance' ? 'performance' : 'practice', false);
	}

	function run(next: Run, alreadyPreviewed = true): void {
		performance = NOTHING_PLAYED;
		skipPreview = alreadyPreviewed;
		runKey++;
		view = next;
	}

	/**
	 * A scored run (a MIDI keyboard, or a spoken reading) counts as one answer on the ladder,
	 * unless the options slowed it below the level's tempo or it was read in chill mode. On the
	 * one-value levels it also counts towards the next interval tier, which then opens.
	 */
	function finish(result: Performance): void {
		performance = result;
		view = 'results';
		const scored = result.input === 'voice' || midi.status === 'ready';
		if (!exercise || !scored || !countsForLadder || chill) return;
		const passed = runPasses(scoreRun(exercise, result));
		progress.record('sight-reading', prefs.level, prefs.exercise, passed);
		if (!isTiered(prefs.level)) return;
		tierOpened = progress.recordTier(prefs.level, tier.tier, passed);
		if (tierOpened !== null) chooseTier(prefs.level, tierOpened);
	}

	const countsForLadder = $derived(
		prefs.tempo === 0 || prefs.tempo >= readingContent(prefs.level, prefs.exercise).tempo
	);

	const loadNotice = async () => {
		const [notice, bar, tiers, text] = await Promise.all([
			import('#lib/components/ProgressNotice.svelte'),
			import('#lib/components/ExerciseProgress.svelte'),
			import('#lib/modules/sight-reading/TierPicker.svelte'),
			import('#lib/modules/sight-reading/ladderText.ts')
		]);
		return {
			ProgressNotice: notice.default,
			ExerciseProgress: bar.default,
			TierPicker: tiers.default,
			...text
		};
	};

	function pick(level: Level, drill: SightReadingDrill, inChill = chill): void {
		chill = inChill;
		updatePrefs({ level, exercise: drill });
		start();
	}

	function openLevel(level: Level): void {
		pick(level, SIGHT_READING_CURRICULUM[level].drills[0].exercise);
	}

	function levelUp(): void {
		if (prefs.level < 10) openLevel((prefs.level + 1) as Level);
	}

	// Opened from Continue on the dashboard: go straight back to an exercise.
	onResume(() => start());

	// `?collect` turns collection mode on for this browser, `?collect=off` turns it off.
	onMount(() => collection.syncWithQuery(window.location.search));
</script>

<svelte:head>
	<title>{m.page_title({ page: m.nav_sight_reading() })}</title>
</svelte:head>

<div class="page">
	<h1>{m.nav_sight_reading()}</h1>
	<p class="lede">{m.sight_reading_lede()}</p>

	{#if view === 'menu'}
		<Menus bind:screen {prefs} onchange={updatePrefs} onpick={pick} {tierAt} ontier={chooseTier} />
	{:else if exercise}
		<p class="label summary">
			{exerciseSummary(
				exercise,
				prefs,
				settings.noteNames,
				view === 'practice' ? 'practice' : 'performance'
			)}
		</p>
		{#await loadNotice() then { ExerciseProgress, TierPicker, SIGHT_READING_DRILL_LABELS, drillAbout }}
			{#if chill}<p class="label chill">{m.sight_chill_badge()}</p>{/if}
			<p class="drill-about">{drillAbout(prefs.exercise)}</p>
			{#if isTiered(prefs.level)}
				<TierPicker
					tier={tier.tier}
					open={tier.open}
					passes={chill ? undefined : tierPasses}
					onpick={(next: number) => {
						chooseTier(prefs.level, next);
						start();
					}}
				/>
			{/if}
			{#if !chill}
				<ExerciseProgress
					track="sight-reading"
					level={prefs.level}
					exercise={prefs.exercise}
					label={SIGHT_READING_DRILL_LABELS[prefs.exercise]}
					labels={SIGHT_READING_DRILL_LABELS}
					onexercise={(next: SightReadingDrill) => pick(prefs.level, next)}
					onlevel={openLevel}
					onlevels={backToMenu}
				/>
			{/if}
		{/await}
		{#key runKey}
			{#if view === 'performance'}
				<PerformanceRun
					{exercise}
					listen={!chill}
					{prefs}
					{skipPreview}
					onfinish={finish}
					onrestart={() => run('performance')}
					onstop={() => (view = 'stopped')}
				/>
			{:else if view === 'practice'}
				<PracticeRun
					{exercise}
					{prefs}
					onperform={() => run('performance')}
					onnext={() => start()}
					onsetup={backToMenu}
				/>
			{:else if view === 'results' || view === 'stopped'}
				<Results
					{exercise}
					{performance}
					scored={performance.input === 'voice' || midi.status === 'ready'}
					stopped={view === 'stopped'}
					{chill}
					showReferences={prefs.referenceNotes}
					canLevelUp={!chill && prefs.level < progress.unlocked('sight-reading')}
					onrestart={() => run('performance')}
					onpractise={() => run('practice')}
					onnext={() => start()}
					onlevelup={levelUp}
					onsetup={backToMenu}
				/>
				{#if view === 'results' && !chill}
					{#if !countsForLadder}
						<p class="note">{m.sight_run_not_counted()}</p>
					{/if}
					{#await loadNotice() then { ProgressNotice, TIER_LABELS }}
						{#if tierOpened !== null}
							<p class="tier-opened" aria-live="polite">
								<strong>{m.sight_tier_opened({ tier: TIER_LABELS[tierOpened]() })}</strong>
							</p>
						{/if}
						<ProgressNotice track="sight-reading" level={prefs.level} onlevel={openLevel} />
					{/await}
				{/if}
			{/if}
		{/key}
	{/if}
</div>

<style>
	.summary {
		margin-bottom: var(--space-2);
	}

	.drill-about {
		max-width: var(--measure);
		margin: 0 0 var(--space-2);
	}

	.chill {
		margin: 0 0 var(--space-1);
	}

	.tier-opened {
		max-width: var(--measure);
		color: var(--good);
	}

	.note {
		max-width: var(--measure);
		color: var(--ink-soft);
		font-style: italic;
	}
</style>
