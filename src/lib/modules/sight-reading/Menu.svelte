<script lang="ts">
	import type { Snippet } from 'svelte';
	import { m } from '#lib/i18n.ts';

	export interface MenuItem {
		id: string;
		label: string;
		hint?: string;
		/** The entry chosen last time, shown as the current one. */
		current?: boolean;
		disabled?: boolean;
	}

	interface Props {
		title: string;
		/** Where the student is, above the title ("Treble clef"). */
		trail?: string;
		items?: readonly MenuItem[];
		onchoose?: (id: string) => void;
		/** Back to the previous menu; none on the first one. */
		onback?: () => void;
		children?: Snippet;
	}

	let { title, trail, items = [], onchoose, onback, children }: Props = $props();
</script>

<!-- One screen of the sight-reading menus: a title, a few big entries, a way back. -->
<section class="menu" aria-label={title}>
	<header>
		{#if onback}
			<button type="button" class="back" onclick={onback}>
				<span aria-hidden="true">←</span>
				{m.sight_menu_back()}
			</button>
		{/if}
		{#if trail}<p class="label trail">{trail}</p>{/if}
		<h2>{title}</h2>
	</header>
	{#if items.length > 0}
		<ul class="entries">
			{#each items as item (item.id)}
				<li>
					<button
						type="button"
						class="entry"
						class:current={item.current}
						disabled={item.disabled}
						onclick={() => onchoose?.(item.id)}
					>
						<span class="name">{item.label}</span>
						{#if item.hint}<span class="hint">{item.hint}</span>{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
	{@render children?.()}
</section>

<style>
	.menu {
		max-width: var(--wide);
		margin: 0 0 var(--space-4);
	}

	header {
		display: grid;
		justify-items: start;
		gap: var(--space-1);
		margin-bottom: var(--space-3);
	}

	h2 {
		margin: 0;
		font-size: var(--step-2);
		line-height: var(--leading-tight);
	}

	.trail {
		margin: 0;
	}

	.back {
		min-height: 0;
		padding: var(--space-1) var(--space-2);
		border-color: transparent;
		color: var(--ink-soft);
		font-size: var(--step--1);
	}

	.entries {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
		gap: var(--space-3);
	}

	.entry {
		display: grid;
		align-content: start;
		gap: var(--space-1);
		width: 100%;
		height: 100%;
		min-height: 5.5rem;
		padding: var(--space-3) var(--space-4);
		text-align: left;
	}

	.entry.current {
		border-color: var(--ink);
	}

	.name {
		font-size: var(--step-1);
		line-height: var(--leading-tight);
	}

	.hint {
		font-size: var(--step--1);
		color: var(--ink-soft);
		line-height: var(--leading-tight);
	}
</style>
