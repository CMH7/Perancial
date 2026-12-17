<script lang="ts">
	// The nav on phones and tablets (below `lg`): a slim top bar, and a tab bar fixed to the bottom
	// with Accounts, Journal, a raised + for a new Transaction, Forecast, and More (a sheet with the
	// other sections). The tab bar's height goes in `--tab-h` so full-height pages stop above it.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import NotificationBell from './NotificationBell.svelte';
	import Sheet from './Sheet.svelte';
	import Wordmark from './Wordmark.svelte';

	let {
		navHeight = $bindable(0),
		recording,
		onnew
	}: {
		navHeight?: number;
		/** Whether the New Transaction drawer is open. */
		recording: boolean;
		onnew: () => void;
	} = $props();

	let tabHeight = $state(0);
	$effect(() => {
		document.documentElement.style.setProperty('--tab-h', `${tabHeight}px`);
		return () => document.documentElement.style.removeProperty('--tab-h');
	});

	let more = $state(false);
	// Going anywhere closes the More sheet.
	$effect(() => {
		void page.url.pathname;
		more = false;
	});

	const ICON = {
		accounts: 'M3 7h18M3 12h18M3 17h18M7 3v18',
		journal: 'M4 4h12l4 4v12H4zM8 10h8M8 14h8M8 18h5',
		forecast: 'M3 19l5-6 4 3 8-10M15 6h5v5',
		scheduled: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
		installments: 'M3 6h18v12H3zM3 10h18M7 15h3',
		persons: 'M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
		settings:
			'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
		more: 'M5 12h.01M12 12h.01M19 12h.01',
		plus: 'M12 5v14M5 12h14'
	};

	const on = (prefix: string) => page.url.pathname.startsWith(prefix);
	const TABS = [
		{ href: resolve('/'), match: '/accounts', label: 'Accounts', icon: ICON.accounts },
		{
			href: resolve('/transactions'),
			match: '/transactions',
			label: 'Journal',
			icon: ICON.journal
		},
		{ href: resolve('/forecast'), match: '/forecast', label: 'Forecast', icon: ICON.forecast }
	];
	const MORE = [
		{ href: resolve('/scheduled'), match: '/scheduled', label: 'Scheduled', icon: ICON.scheduled },
		{
			href: resolve('/installments'),
			match: '/installments',
			label: 'Installments',
			icon: ICON.installments
		},
		{ href: resolve('/persons'), match: '/persons', label: 'Persons', icon: ICON.persons },
		{ href: resolve('/settings'), match: '/settings', label: 'Settings', icon: ICON.settings }
	];
	const moreActive = $derived(MORE.some((m) => on(m.match)));
</script>

{#snippet icon(d: string, cls = 'size-6')}
	<svg
		viewBox="0 0 24 24"
		class={cls}
		fill="none"
		stroke="currentColor"
		stroke-width="1.75"
		stroke-linecap="round"
		stroke-linejoin="round"
		aria-hidden="true"><path {d} /></svg
	>
{/snippet}

{#snippet tab(t: (typeof TABS)[number])}
	<a
		href={t.href}
		aria-current={on(t.match) ? 'page' : undefined}
		class="flex flex-col items-center gap-0.5 pt-2 pb-1.5 {on(t.match)
			? 'font-semibold text-gray-900'
			: 'text-gray-500'}">{@render icon(t.icon)}{t.label}</a
	>
{/snippet}

<header
	bind:offsetHeight={navHeight}
	class="sticky top-0 z-30 flex items-center justify-between border-b bg-white px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2"
>
	<a href={resolve('/')} class="text-lg"><Wordmark /></a>
	<NotificationBell />
</header>

<nav
	bind:offsetHeight={tabHeight}
	aria-label="Sections"
	class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t bg-white pb-[env(safe-area-inset-bottom)] text-[11px]"
>
	{@render tab(TABS[0])}
	{@render tab(TABS[1])}
	<div class="grid place-items-center">
		<button
			data-overlay-keep
			onclick={onnew}
			aria-label="New Transaction"
			aria-expanded={recording}
			class="-mt-5 grid size-13 place-items-center rounded-full bg-gray-900 text-white shadow-lg ring-4 ring-gray-100"
			>{@render icon(ICON.plus, 'size-6')}</button
		>
	</div>
	{@render tab(TABS[2])}
	<button
		data-overlay-keep
		onclick={() => (more = !more)}
		aria-expanded={more}
		class="flex flex-col items-center gap-0.5 pt-2 pb-1.5 {more || moreActive
			? 'font-semibold text-gray-900'
			: 'text-gray-500'}">{@render icon(ICON.more)}More</button
	>
</nav>

{#if more}
	<Sheet label="More sections" bottom="var(--tab-h, 0px)" onclose={() => (more = false)}>
		<div class="px-2 pb-2">
			{#each MORE as m (m.href)}
				<a
					href={m.href}
					aria-current={on(m.match) ? 'page' : undefined}
					class="flex items-center gap-3 rounded-lg px-4 py-3 text-base {on(m.match)
						? 'bg-gray-100 font-semibold text-gray-900'
						: 'text-gray-700'}">{@render icon(m.icon, 'size-5')}{m.label}</a
				>
			{/each}
		</div>
	</Sheet>
{/if}
