<script lang="ts">
	// PROTOTYPE (throwaway) variant C: wordmark row, then a horizontally scrolling tab strip with
	// every section (like the desktop nav, squeezed). A floating + button records a Transaction.
	import { page } from '$app/state';
	import NotificationBell from '#lib/components/NotificationBell.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import Icon from './Icon.svelte';
	import { SECTIONS } from './mobile-shell.svelte.ts';

	let { navHeight = $bindable(0), onnew }: { navHeight?: number; onnew: () => void } = $props();
	let strip = $state<HTMLElement>();
	const active = (m: string) => page.url.pathname.startsWith(m);
	$effect(() => {
		void page.url.pathname;
		strip?.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
	});
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- PROTOTYPE -->

<header bind:offsetHeight={navHeight} class="sticky top-0 z-30 border-b bg-white text-sm">
	<div class="flex items-center justify-between px-4 pt-2">
		<a href="/" class="text-lg"><Wordmark /></a>
		<NotificationBell />
	</div>
	<nav bind:this={strip} class="flex gap-1 overflow-x-auto px-2 [scrollbar-width:none]">
		{#each SECTIONS as s (s.href)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a
				href={s.href}
				aria-current={active(s.match) ? 'page' : undefined}
				class="shrink-0 border-b-2 px-3 py-2.5 whitespace-nowrap {active(s.match)
					? 'border-gray-900 font-semibold text-gray-900'
					: 'border-transparent text-gray-500'}">{s.label}</a
			>
		{/each}
	</nav>
</header>

<button
	data-overlay-keep
	onclick={onnew}
	aria-label="New Transaction"
	class="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-2xl bg-gray-900 text-white shadow-lg"
	><Icon name="plus" class="size-7" /></button
>
