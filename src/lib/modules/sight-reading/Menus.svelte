<script lang="ts">
	import GuideText from '#lib/components/GuideText.svelte';
	import MidiStatus from '#lib/components/MidiStatus.svelte';
	import ModuleIntro from '#lib/components/ModuleIntro.svelte';
	import { SIGHT_READING_GUIDES } from '#lib/content/guides.ts';
	import { m } from '#lib/i18n.ts';
	import type { Level } from '#lib/music/levels.ts';
	import type { SightReadingDrill } from '#lib/music/sightReadingLevels.ts';
	import { openDrill, SIGHT_READING_CURRICULUM } from '#lib/progress/curriculum.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { voiceProfile } from '#lib/state/voiceProfile.svelte.ts';
	import Menu, { type MenuItem } from './Menu.svelte';
	import { type MenuScreen, type SightReadingPrefs, STAFF_LABELS, type StaffChoice } from './prefs';

	interface Props {
		screen: MenuScreen;
		prefs: SightReadingPrefs;
		onchange: (patch: Partial<SightReadingPrefs>) => void;
		/** Starts an exercise; `chill` runs are never graded. */
		onpick: (level: Level, drill: SightReadingDrill, chill: boolean) => void;
		tierAt: (level: Level) => { tier: number; open: number };
		ontier: (level: Level, tier: number) => void;
	}

	let { screen = $bindable(), prefs, onchange, onpick, tierAt, ontier }: Props = $props();

	const spoken = $derived(prefs.mode === 'performance' && prefs.input === 'voice');
	const canStart = $derived(!spoken || voiceProfile.for(settings.noteNames) !== null);
	const trail = $derived(m.sight_menu_trail({ staff: STAFF_LABELS[prefs.staff] }));
	const staffs = $derived<StaffChoice[]>(
		prefs.input === 'voice' ? ['treble', 'bass'] : ['treble', 'bass', 'grand']
	);
	const STAFF_NAMES: Record<StaffChoice, () => string> = {
		treble: m.staff_treble,
		bass: m.staff_bass,
		grand: m.staff_grand
	};

	const clefItems = $derived<MenuItem[]>(
		staffs.map((staff) => ({
			id: staff,
			label: STAFF_NAMES[staff](),
			current: staff === prefs.staff
		}))
	);

	// The exercise's name comes with the ladder's words, loaded after the menu shows.
	let drillLabels = $state<Record<SightReadingDrill, string> | null>(null);
	void import('./ladderText').then((text) => (drillLabels = text.SIGHT_READING_DRILL_LABELS));

	const loadLadder = async () => {
		const [panel, map, text] = await Promise.all([
			import('#lib/components/ProgressPanel.svelte'),
			import('#lib/components/StageMap.svelte'),
			import('./ladderText')
		]);
		return { ProgressPanel: panel.default, StageMap: map.default, ...text };
	};

	function chooseStaff(staff: string): void {
		onchange({ staff: staff as StaffChoice });
		screen = 'home';
	}

	function chooseHome(id: string): void {
		if (id === 'start') onpick(prefs.level, prefs.exercise, false);
		else screen = id as MenuScreen;
	}
</script>

{#if screen === 'clef'}
	<ModuleIntro
		module="sight-reading"
		tracks={['sight-reading']}
		onplace={(level: Level) =>
			onchange({ ...openDrill(SIGHT_READING_CURRICULUM, { ...prefs, level }, level) })}
	/>
	<Menu title={m.sight_menu_clef()} items={clefItems} onchoose={chooseStaff}>
		<p class="hint">{m.sight_menu_clef_hint()}</p>
	</Menu>
{:else if screen === 'home'}
	<Menu
		title={m.sight_menu_home()}
		{trail}
		onback={() => (screen = 'clef')}
		onchoose={chooseHome}
		items={[
			{
				id: 'start',
				label: m.sight_menu_start({ level: prefs.level }),
				hint: canStart
					? m.sight_menu_start_hint({ exercise: drillLabels?.[prefs.exercise] ?? '…' })
					: m.sight_menu_voice_first(),
				disabled: !canStart
			},
			{ id: 'ladder', label: m.sight_menu_ladder(), hint: m.sight_menu_ladder_hint() },
			{ id: 'chill', label: m.sight_menu_chill(), hint: m.sight_menu_chill_hint() },
			{ id: 'options', label: m.options_label(), hint: m.sight_menu_options_hint() }
		]}
	>
		{#if prefs.mode === 'performance' && prefs.input === 'midi'}
			<div class="actions"><MidiStatus /></div>
		{/if}
	</Menu>
{:else if screen === 'ladder'}
	<Menu title={m.sight_menu_ladder()} {trail} onback={() => (screen = 'home')}>
		<!-- The ladder loads after the page: it is most of what the menu shows, not what it needs first. -->
		{#await loadLadder() then { ProgressPanel, StageMap, SIGHT_READING_DRILL_LABELS, stageAbout }}
			<ProgressPanel track="sight-reading" />
			<StageMap
				module="sight-reading"
				curriculum={SIGHT_READING_CURRICULUM}
				labels={SIGHT_READING_DRILL_LABELS}
				onpick={(level: Level, drill: SightReadingDrill) => onpick(level, drill, false)}
				equivalents={false}
				describe={stageAbout}
			/>
		{/await}
		<GuideText guide={SIGHT_READING_GUIDES.intro} />
		<GuideText guide={SIGHT_READING_GUIDES.landmarks} open={prefs.level <= 3} />
		<GuideText guide={SIGHT_READING_GUIDES.technique} />
		<GuideText guide={SIGHT_READING_GUIDES.modes} />
	</Menu>
{:else if screen === 'chill'}
	{#await import('./ChillMenu.svelte') then { default: ChillMenu }}
		<ChillMenu
			{trail}
			unlocked={progress.unlocked('sight-reading')}
			{tierAt}
			onpick={(level: Level, drill: SightReadingDrill) => onpick(level, drill, true)}
			{ontier}
			onback={() => (screen = 'home')}
		/>
	{/await}
{:else}
	<Menu title={m.options_label()} {trail} onback={() => (screen = 'home')}>
		{#await import('./Setup.svelte') then { default: Setup }}
			<Setup {prefs} {onchange} />
		{/await}
		<div class="actions">
			<button type="button" class="primary" onclick={() => (screen = 'home')}>
				{m.sight_menu_done()}
			</button>
		</div>
	</Menu>
{/if}

<style>
	.hint {
		max-width: var(--measure);
		margin: var(--space-3) 0 0;
		color: var(--ink-soft);
	}
</style>
