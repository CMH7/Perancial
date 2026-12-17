<script lang="ts">
	// A bottom sheet for phones: slides up over a dimmed page. Esc, or a tap outside it, calls
	// `onclose` (it is a drawer layer in overlays.svelte.ts). `bottom` lifts it above fixed chrome
	// such as the tab bar; `height` fixes its height (else it fits its content).
	import type { Snippet } from 'svelte';
	import { openLayer } from '#lib/overlays.svelte.ts';

	let {
		onclose,
		label,
		bottom = '0px',
		height,
		children
	}: {
		onclose: () => void;
		/** Accessible name of the sheet. */
		label: string;
		bottom?: string;
		height?: string;
		children: Snippet;
	} = $props();

	let el = $state<HTMLElement>();
	$effect(() => openLayer({ kind: 'drawer', close: () => onclose(), el: () => el }));
</script>

<div class="fixed inset-0 z-40 bg-black/30" aria-hidden="true"></div>
<div
	bind:this={el}
	role="dialog"
	aria-label={label}
	class="fixed inset-x-0 z-40 flex max-h-[85dvh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl"
	style:bottom
	style:height
>
	<div class="mx-auto my-2 h-1 w-10 shrink-0 rounded-full bg-gray-300" aria-hidden="true"></div>
	<div class="min-h-0 flex-1">{@render children()}</div>
</div>
