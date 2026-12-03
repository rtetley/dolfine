<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		prompt: Snippet;
		/** Staves and other things to look at; the answer is shown here too, never below the buttons. */
		stage?: Snippet;
		answer?: Snippet;
		actions: Snippet;
		/** Hints before the check, verdicts after it: always below the buttons, in reserved room. */
		feedback?: Snippet;
	}

	let { prompt, stage, answer, actions, feedback }: Props = $props();
</script>

<section class="exercise-frame">
	<div class="prompt">{@render prompt()}</div>
	{#if stage}<div class="stage">{@render stage()}</div>{/if}
	{#if answer}<div class="answer">{@render answer()}</div>{/if}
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
		max-width: var(--measure);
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
