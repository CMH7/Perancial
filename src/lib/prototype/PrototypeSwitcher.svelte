<script lang="ts">
	// PROTOTYPE (throwaway): floating variant switcher. Dev builds only. ← / → cycle too.
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { isTyping } from '#lib/overlays.svelte.ts';
	import { shell, VARIANTS } from './mobile-shell.svelte.ts';

	const i = $derived(VARIANTS.findIndex((v) => v.key === shell.variant));
	const current = $derived(VARIANTS[i]);

	function step(d: number) {
		const next = VARIANTS[(i + d + VARIANTS.length) % VARIANTS.length].key;
		shell.set(next);
		const url = new URL(page.url.href);
		url.searchParams.set('variant', next);
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- same page, new query
		goto(url, { replaceState: true });
	}
	function onkeydown(e: KeyboardEvent) {
		if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.key === 'ArrowLeft') step(-1);
		if (e.key === 'ArrowRight') step(1);
	}
</script>

<svelte:window {onkeydown} />

<div
	class="fixed top-[calc(var(--nav-h,0px)+0.25rem)] right-2 z-[100] opacity-80 flex items-center gap-1 rounded-full bg-fuchsia-700 px-1 py-1 text-xs text-white shadow-lg ring-2 ring-white"
	style="font-family: ui-monospace, monospace"
>
	<button class="rounded-full px-2 py-0.5 hover:bg-fuchsia-600" onclick={() => step(-1)}>←</button>
	<span class="px-1 whitespace-nowrap">{current.key} ({current.name})</span>
	<button class="rounded-full px-2 py-0.5 hover:bg-fuchsia-600" onclick={() => step(1)}>→</button>
</div>
