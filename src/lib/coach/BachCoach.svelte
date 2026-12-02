<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import BachAvatar from './BachAvatar.svelte';
	import { coach } from './coach.svelte';

	const state = $derived(coach.state);
	const advice = $derived.by(() => {
		const current = state.advice;
		if (!current) return null;
		return current.kind === 'item'
			? m.bach_advice_item({ item: current.item, count: current.count })
			: m.bach_advice_exercise({ exercise: current.exercise, count: current.count });
	});
</script>

<aside class="coach" aria-label={m.bach_label()}>
	<BachAvatar mood={state.mood} />
	<div class="speech" role="status">
		{#if advice}
			<div class="bubble">
				<p>{advice}</p>
				<button type="button" onclick={() => coach.dismiss()}>{m.bach_dismiss()}</button>
			</div>
		{/if}
	</div>
</aside>

<style>
	.coach {
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		max-width: var(--measure);
		margin: var(--space-2) 0 var(--space-4);
	}

	.speech {
		flex: 1;
	}

	.bubble {
		position: relative;
		display: grid;
		gap: var(--space-2);
		justify-items: start;
		padding: var(--space-3) var(--space-4);
		border: 1px solid var(--rule-strong);
		border-radius: var(--radius);
		background: var(--paper-deep);
	}

	.bubble::before {
		content: '';
		position: absolute;
		top: 1.5rem;
		left: -0.45rem;
		width: 0.8rem;
		height: 0.8rem;
		border-left: 1px solid var(--rule-strong);
		border-bottom: 1px solid var(--rule-strong);
		background: var(--paper-deep);
		transform: rotate(45deg);
	}

	.bubble p {
		margin: 0;
		font-style: italic;
	}
</style>
