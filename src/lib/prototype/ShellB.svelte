<script lang="ts">
	// PROTOTYPE (throwaway) variant B: top bar with a hamburger, the section's name, and + ; every
	// section lives in a left slide-out drawer. No bottom chrome: the page gets the full height.
	import { page } from '$app/state';
	import NotificationBell from '#lib/components/NotificationBell.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import Icon from './Icon.svelte';
	import { SECTIONS } from './mobile-shell.svelte.ts';

	let { navHeight = $bindable(0), onnew }: { navHeight?: number; onnew: () => void } = $props();
	let open = $state(false);
	$effect(() => {
		void page.url.pathname;
		open = false;
	});
	const active = (m: string) => page.url.pathname.startsWith(m);
	const title = $derived(SECTIONS.find((s) => active(s.match))?.label ?? 'Perancial');
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- PROTOTYPE -->

<header
	bind:offsetHeight={navHeight}
	class="sticky top-0 z-30 flex items-center gap-2 border-b bg-white px-2 py-2 text-sm"
>
	<button
		onclick={() => (open = true)}
		class="grid size-10 place-items-center rounded-md text-gray-700 hover:bg-gray-100"
		aria-label="Open menu"
		aria-expanded={open}><Icon name="menu" class="size-6" /></button
	>
	<h1 class="flex-1 truncate text-base font-semibold">{title}</h1>
	<NotificationBell />
	<button
		data-overlay-keep
		onclick={onnew}
		class="flex items-center gap-1 rounded-md bg-gray-900 px-3 py-2 text-white"
		aria-label="New Transaction"><Icon name="plus" class="size-4" />New</button
	>
</header>

{#if open}
	<button
		class="fixed inset-0 z-40 bg-black/30"
		aria-label="Close menu"
		onclick={() => (open = false)}
	></button>
	<nav
		class="fixed inset-y-0 left-0 z-40 flex w-72 max-w-[85vw] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-xl"
	>
		<div class="border-b px-5 py-4 text-xl"><Wordmark /></div>
		<div class="flex-1 overflow-y-auto p-2">
			{#each SECTIONS as s (s.href)}
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a
					href={s.href}
					aria-current={active(s.match) ? 'page' : undefined}
					class="flex items-center gap-3 rounded-lg px-3 py-3 text-base {active(s.match)
						? 'bg-gray-100 font-semibold text-gray-900'
						: 'text-gray-600'}"><Icon name={s.icon} />{s.label}</a
				>
			{/each}
		</div>
	</nav>
{/if}
