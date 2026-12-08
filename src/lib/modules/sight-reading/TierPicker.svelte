<script lang="ts">
	import { m } from '#lib/i18n.ts';
	import { INTERVAL_TIERS, TOP_TIER } from '#lib/music/intervalTiers.ts';
	import { TIER_PASSES } from '#lib/progress/tiers.ts';
	import { TIER_LABELS } from './ladderText';

	interface Props {
		/** The tier being read. */
		tier: number;
		/** The highest tier open. */
		open: number;
		/** Passing runs on the highest open tier, towards the next one; omitted when not graded. */
		passes?: number;
		onpick: (tier: number) => void;
	}

	let { tier, open, passes, onpick }: Props = $props();

	const label = (index: number): string => TIER_LABELS[index]();
</script>

<div class="tiers">
	<div class="choices" role="group" aria-label={m.sight_tier_label()}>
		<span class="label">{m.sight_tier_label()}</span>
		{#each INTERVAL_TIERS as { id }, index (id)}
			<button
				type="button"
				class:current={index === tier}
				aria-pressed={index === tier}
				disabled={index > open}
				onclick={() => onpick(index)}
			>
				{label(index)}
			</button>
		{/each}
	</div>
	{#if passes !== undefined && open < TOP_TIER}
		<p class="towards">
			{m.sight_tier_towards({ passes, required: TIER_PASSES, tier: label(open + 1) })}
		</p>
	{/if}
</div>

<style>
	.tiers {
		max-width: var(--measure);
		margin: 0 0 var(--space-3);
	}

	.choices {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--space-2);
	}

	.choices .label {
		margin-right: var(--space-1);
	}

	button {
		min-height: 0;
		padding: var(--space-1) var(--space-3);
		font-size: var(--step--1);
	}

	.current {
		border-color: var(--ink);
		background: var(--paper-deep);
		font-weight: 600;
	}

	.towards {
		margin: var(--space-1) 0 0;
		font-size: var(--step--1);
		color: var(--ink-soft);
	}
</style>
