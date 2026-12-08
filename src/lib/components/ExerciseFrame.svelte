<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		prompt: Snippet;
		/** Staves and other things to look at; the answer is shown here too, never below the buttons. */
		stage?: Snippet;
		answer?: Snippet;
		/** A second answer, such as the parent-scale circle: beside the first where there is room. */
		aside?: Snippet;
		actions: Snippet;
		/** Hints before the check, verdicts after it: always below the buttons, in reserved room. */
		feedback?: Snippet;
	}

	let { prompt, stage, answer, aside, actions, feedback }: Props = $props();
</script>

<section class="exercise-frame">
	<div class="prompt">{@render prompt()}</div>
	{#if stage}<div class="stage">{@render stage()}</div>{/if}
	{#if aside}
		<div class="answers">
			{#if answer}<div class="answer">{@render answer()}</div>{/if}
			<div class="aside">{@render aside()}</div>
		</div>
	{:else if answer}
		<div class="answer">{@render answer()}</div>
	{/if}
	<div class="bar">{@render actions()}</div>
	<div class="feedback" aria-live="polite">{@render feedback?.()}</div>
</section>

<style>
	.exercise-frame {
		display: grid;
		gap: var(--space-3);
		max-width: var(--wide);
		overflow-anchor: none;
	}

	.prompt {
		font-size: var(--step-1);
		max-width: 64rem;
	}

	.prompt :global(p) {
		margin: 0;
	}

	.stage,
	.answer {
		display: grid;
		gap: var(--space-2);
		align-content: start;
	}

	.answers {
		display: grid;
		gap: var(--space-3) var(--space-5);
		align-items: start;
	}

	@media (min-width: 48rem) {
		.answers {
			grid-template-columns: minmax(0, 1fr) auto;
		}
	}

	.bar {
		display: flex;
		flex-wrap: nowrap;
		gap: var(--space-3);
		align-items: center;
		min-height: var(--control-height);
		overflow-x: auto;
		scrollbar-width: thin;
	}

	.bar :global(button) {
		flex: none;
	}

	.feedback {
		min-height: calc(3 * var(--step-0) * var(--leading));
		border-top: var(--border) solid var(--rule);
		padding-top: var(--space-2);
	}

	.feedback :global(p) {
		margin: 0 0 var(--space-1);
	}

	@media (max-width: 40rem) {
		.prompt {
			font-size: var(--step-0);
		}

		.exercise-frame {
			gap: var(--space-2);
		}
	}
</style>
