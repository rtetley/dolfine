<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { isTiered } from '#lib/music/intervalTiers.ts';
	import { type Level, LEVELS } from '#lib/music/levels.ts';
	import type { SightReadingDrill } from '#lib/music/sightReadingLevels.ts';
	import { SIGHT_READING_CURRICULUM } from '#lib/progress/curriculum.ts';
	import { stageTitle } from '#lib/progress/labels.ts';
	import { SIGHT_READING_DRILL_LABELS, stageAbout } from './ladderText';
	import Menu from './Menu.svelte';
	import TierPicker from './TierPicker.svelte';

	interface Props {
		trail: string;
		/** The highest level open: chill mode reads any level the ladder has reached. */
		unlocked: Level;
		/** The tier to read on a one-value level, and the highest open there. */
		tierAt: (level: Level) => { tier: number; open: number };
		onpick: (level: Level, drill: SightReadingDrill) => void;
		ontier: (level: Level, tier: number) => void;
		onback: () => void;
	}

	let { trail, unlocked, tierAt, onpick, ontier, onback }: Props = $props();

	const levels = $derived(LEVELS.filter((level) => level <= unlocked));
</script>

<Menu title={m.sight_menu_chill()} {trail} {onback}>
	<p class="lede">{m.sight_chill_lede()}</p>
	<ol class="levels">
		{#each levels as level (level)}
			{@const titleId = `chill-level-${level}`}
			<li>
				<section aria-labelledby={titleId}>
					<h3 id={titleId}>
						<span class="label">{m.level_option({ level })}</span>
						{stageTitle('sight-reading', level)}
					</h3>
					<p class="about">{stageAbout(level)}</p>
					{#if isTiered(level)}
						{@const { tier, open } = tierAt(level)}
						<TierPicker {tier} {open} onpick={(next: number) => ontier(level, next)} />
					{/if}
					<div class="drills">
						{#each SIGHT_READING_CURRICULUM[level].drills as { exercise } (exercise)}
							<button type="button" onclick={() => onpick(level, exercise)}>
								{SIGHT_READING_DRILL_LABELS[exercise]}
							</button>
						{/each}
					</div>
				</section>
			</li>
		{/each}
	</ol>
	{#if unlocked < 10}<p class="more">{m.sight_chill_more()}</p>{/if}
</Menu>

<style>
	.lede,
	.about,
	.more {
		max-width: var(--measure);
		color: var(--ink-soft);
	}

	.lede {
		margin: 0 0 var(--space-3);
	}

	.levels {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.levels > li {
		padding: var(--space-3) 0;
		border-top: 1px solid var(--rule);
	}

	h3 {
		margin: 0;
		font-size: var(--step-1);
		line-height: var(--leading-tight);
	}

	h3 .label {
		display: block;
	}

	.about {
		margin: var(--space-1) 0 var(--space-2);
		font-size: var(--step--1);
	}

	.drills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-2);
	}

	.more {
		font-size: var(--step--1);
		font-style: italic;
	}
</style>
