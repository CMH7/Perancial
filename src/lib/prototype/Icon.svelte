<script lang="ts">
	// PROTOTYPE (throwaway): stroke icon from ICONS.
	import { ICONS } from './mobile-shell.svelte.ts';
	let { name, class: cls = 'size-5' }: { name: string; class?: string } = $props();
</script>

<svg
	viewBox="0 0 24 24"
	class={cls}
	fill="none"
	stroke="currentColor"
	stroke-width="1.75"
	stroke-linecap="round"
	stroke-linejoin="round"
	aria-hidden="true"><path d={ICONS[name]} /></svg
>
