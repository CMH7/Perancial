<script lang="ts">
	// PROTOTYPE (throwaway) variant A: slim top bar + fixed bottom tab bar (3 primary sections,
	// a raised + for New Transaction, and More opening a bottom sheet with the rest).
	import { page } from '$app/state';
	import NotificationBell from '#lib/components/NotificationBell.svelte';
	import Wordmark from '#lib/components/Wordmark.svelte';
	import Icon from './Icon.svelte';
	import { SECTIONS } from './mobile-shell.svelte.ts';

	let { navHeight = $bindable(0), onnew }: { navHeight?: number; onnew: () => void } = $props();
	let tabHeight = $state(0);
	let more = $state(false);
	$effect(() => {
		document.documentElement.style.setProperty('--tab-h', `${tabHeight}px`);
		return () => document.documentElement.style.removeProperty('--tab-h');
	});
	$effect(() => {
		void page.url.pathname;
		more = false;
	});

	const active = (m: string) => page.url.pathname.startsWith(m);
	const primary = SECTIONS.filter((s) => s.primary);
	const rest = SECTIONS.filter((s) => !s.primary);
	const restActive = $derived(rest.some((s) => active(s.match)));
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -- PROTOTYPE -->

<header
	bind:offsetHeight={navHeight}
	class="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 py-2 text-sm"
>
	<a href="/" class="text-lg"><Wordmark /></a>
	<NotificationBell />
</header>

<nav
	bind:offsetHeight={tabHeight}
	class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)] text-[11px]"
>
	{#each primary.slice(0, 2) as s (s.href)}
		{@render tab(s.href, s.label, s.icon, active(s.match))}
	{/each}
	<div class="grid place-items-center">
		<button
			data-overlay-keep
			onclick={onnew}
			aria-label="New Transaction"
			class="-mt-5 grid size-13 place-items-center rounded-full bg-gray-900 text-white shadow-lg ring-4 ring-gray-100"
			><Icon name="plus" class="size-6" /></button
		>
	</div>
	{@render tab(primary[2].href, primary[2].label, primary[2].icon, active(primary[2].match))}
	<button
		onclick={() => (more = !more)}
		class="flex flex-col items-center gap-0.5 py-2 {more || restActive
			? 'text-gray-900'
			: 'text-gray-500'}"
		aria-expanded={more}><Icon name="more" class="size-6" />More</button
	>
</nav>

{#snippet tab(href: string, label: string, icon: string, on: boolean)}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a
		{href}
		aria-current={on ? 'page' : undefined}
		class="flex flex-col items-center gap-0.5 py-2 {on ? 'font-semibold text-gray-900' : 'text-gray-500'}"
		><Icon name={icon} class="size-6" />{label}</a
	>
{/snippet}

{#if more}
	<button
		class="fixed inset-0 z-[35] bg-black/30"
		aria-label="Close menu"
		onclick={() => (more = false)}
	></button>
	<div
		class="fixed inset-x-0 z-[35] rounded-t-2xl bg-white p-2 shadow-xl"
		style="bottom: var(--tab-h)"
	>
		<div class="mx-auto mb-2 h-1 w-10 rounded-full bg-gray-300"></div>
		{#each rest as s (s.href)}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a
				href={s.href}
				class="flex items-center gap-3 rounded-lg px-4 py-3 text-base {active(s.match)
					? 'bg-gray-100 font-semibold'
					: ''}"><Icon name={s.icon} />{s.label}</a
			>
		{/each}
	</div>
{/if}
