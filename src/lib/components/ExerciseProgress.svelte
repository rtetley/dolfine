<script lang="ts" generics="E extends string">
	import { m } from '#lib/i18n.ts';
	import type { Level } from '#lib/music/levels.ts';
	import { type GradedModule, nextExercise, ruleFor } from '#lib/progress/curriculum.ts';
	import { drillStanding, trackOf } from '#lib/progress/ladder.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import LevelProgress from './LevelProgress.svelte';

	interface Props {
		track: GradedModule;
		level: Level;
		exercise: E;
		label: string;
		labels: Readonly<Record<E, string>>;
		/** Opens another exercise of the same level. */
		onexercise: (exercise: E) => void;
		/** Back to the level map, once the whole level is passed. */
		onlevels: () => void;
	}

	let { track, level, exercise, label, labels, onexercise, onlevels }: Props = $props();

	const state = $derived(trackOf(progress.state, track));
	const passed = (id: string): boolean =>
		drillStanding(state, level, id, ruleFor(track, level, id)).passed;
	const done = $derived(passed(exercise));
	const isExercise = (id: string | null): id is E => id !== null && id in labels;
	const following = $derived.by(() => {
		const id = done ? nextExercise(track, level, exercise, passed) : null;
		return isExercise(id) ? id : null;
	});
	const opened = $derived(state.unlocked > level ? state.unlocked : null);
</script>

<section class="exercise-progress" aria-label={m.exercise_progress_label()}>
	<LevelProgress {track} {level} exercise={{ id: exercise, label }} />
	{#if done}
		{#if following}
			<button type="button" class="primary" onclick={() => onexercise(following)}>
				{m.exercise_next({ exercise: labels[following] })}
			</button>
		{:else}
			<button type="button" class="primary" onclick={onlevels}>
				{opened ? m.exercise_level_done({ level: opened }) : m.action_back_to_levels()}
			</button>
		{/if}
	{/if}
</section>

<style>
	.exercise-progress {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2) var(--space-4);
		max-width: var(--measure);
		margin: var(--space-2) 0 var(--space-4);
	}

	.exercise-progress > :global(.level-progress) {
		flex: 1 1 16rem;
	}
</style>
