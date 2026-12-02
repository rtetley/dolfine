<script lang="ts">
	import type { Mood } from './coach';

	interface Props {
		mood: Mood;
		size?: number;
	}

	let { mood, size = 88 }: Props = $props();

	// An engraved medallion in the line style of the dolphin: wig, face and coat, with the brows
	// and the mouth carrying the mood.
	const BROWS: Record<Mood, string> = {
		calm: 'M41.5 44.5 Q45 43 48.5 44.5 M51.5 44.5 Q55 43 58.5 44.5',
		pleased: 'M41.5 43.5 Q45 40.5 48.5 43 M51.5 43 Q55 40.5 58.5 43.5',
		concerned: 'M41.5 42.5 L48.5 45 M58.5 42.5 L51.5 45'
	};
	const MOUTHS: Record<Mood, string> = {
		calm: 'M46 60.5 Q50 61.5 54 60.5',
		pleased: 'M45 59.5 Q50 64.5 55 59.5',
		concerned: 'M45.5 62 Q50 58.5 54.5 62'
	};
	const CURLS = [
		[34.5, 45],
		[32.5, 53.5],
		[33, 62],
		[35.5, 70],
		[65.5, 45],
		[67.5, 53.5],
		[67, 62],
		[64.5, 70]
	] as const;
</script>

<svg
	class="bach"
	class:pleased={mood === 'pleased'}
	class:concerned={mood === 'concerned'}
	width={size}
	height={size}
	viewBox="0 0 100 100"
	aria-hidden="true"
>
	<g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
		<circle cx="50" cy="50" r="47" fill="var(--paper)" stroke-width="2.2" />
		<circle cx="50" cy="50" r="43.5" stroke-width="0.7" />
		<path
			d="M18 90 C22 79 35 74 50 74 C65 74 78 79 82 90"
			fill="var(--paper-deep)"
			stroke-width="1.6"
		/>
		<path d="M27 86 L31 79 M33 88 L36 78 M67 88 L64 78 M73 86 L69 79" stroke-width="0.5" />
		<path d="M44.5 75 L50 85 L55.5 75" fill="var(--paper)" stroke-width="1.1" />
		<path d="M47 78 L50 83 L53 78" stroke-width="0.5" />
		<path
			d="M36.5 42 C33 27 43 19.5 50 21 C57 19.5 67 27 63.5 42"
			fill="var(--paper-deep)"
			stroke-width="1.6"
		/>
		<path d="M41 27 Q44 24 47 26 M53 26 Q56 24 59 27 M45 31 Q50 28 55 31" stroke-width="0.6" />
		{#each CURLS as [cx, cy], i (i)}
			<circle {cx} {cy} r="4.4" fill="var(--paper-deep)" stroke-width="1.2" />
			<path d="M{cx - 2} {cy} q2 -2.4 4 0" stroke-width="0.5" />
		{/each}
		<ellipse cx="50" cy="51" rx="13" ry="16.5" fill="var(--paper)" stroke-width="1.5" />
		<path d={BROWS[mood]} stroke-width="1.1" />
		<circle cx="45" cy="48.2" r="1.15" fill="currentColor" stroke="none" />
		<circle cx="55" cy="48.2" r="1.15" fill="currentColor" stroke="none" />
		<path d="M50.5 49 L49 55.5 L51.5 56.2" stroke-width="0.9" />
		<path d={MOUTHS[mood]} stroke-width="1.1" />
		<path d="M44 64.5 Q50 69 56 64.5" stroke-width="0.6" />
		<path d="M40.5 55 Q42 58 41.5 60 M59.5 55 Q58 58 58.5 60" stroke-width="0.45" />
	</g>
</svg>

<style>
	.bach {
		display: block;
		color: var(--accent);
		transition: transform var(--duration) ease;
	}

	.pleased {
		transform: rotate(-4deg);
	}

	.concerned {
		transform: translateY(1px) rotate(3deg);
	}

	@media (prefers-reduced-motion: reduce) {
		.bach {
			transition: none;
		}
	}
</style>
