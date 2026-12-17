<script lang="ts">
	// The list-and-detail shell the Accounts, Journal, Scheduled and Installments pages share: a left
	// pane beside the main area, filling the window under the nav bar, each scrolling on its own.
	// The pane collapses to a slim strip (its own toggle, or `[`), remembered per page on this
	// browser. The pane snippet draws both states; it reads `collapsed` to know which.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { MediaQuery } from 'svelte/reactivity';
	import { shell } from '#lib/prototype/mobile-shell.svelte.ts';

	let {
		storageKey,
		collapsed = $bindable(false),
		width = '24rem',
		pane,
		children
	}: {
		/** localStorage key for the collapsed state. */
		storageKey: string;
		collapsed?: boolean;
		width?: string;
		pane: Snippet;
		children: Snippet;
	} = $props();

	// PROTOTYPE (throwaway): below `md` the pane is a sheet (A), an off-canvas drawer (B) or stacked
	// over the page (C). There `collapsed` means "pane hidden", starts hidden, and isn't remembered.
	const narrow = new MediaQuery('width < 48rem');
	const mobile = $derived(narrow.current);
	let desktopCollapsed = false;

	// Private windows can refuse storage; the state just isn't remembered.
	try {
		// svelte-ignore state_referenced_locally
		collapsed = localStorage.getItem(storageKey) === '1';
	} catch {
		/* not remembered */
	}
	// svelte-ignore state_referenced_locally
	desktopCollapsed = collapsed;
	$effect(() => {
		if (mobile) {
			collapsed = true;
		} else {
			collapsed = desktopCollapsed;
		}
	});
	// Picking something in the pane on a phone closes it.
	$effect(() => {
		void page.url.href;
		if (narrow.current && shell.variant !== 'C') collapsed = true;
	});
	$effect(() => {
		if (mobile) return;
		desktopCollapsed = collapsed;
		try {
			localStorage.setItem(storageKey, collapsed ? '1' : '0');
		} catch {
			/* not remembered */
		}
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key !== '[' || e.ctrlKey || e.metaKey || e.altKey) return;
		const t = e.target;
		if (t instanceof Element && t.closest('input, textarea, select, [contenteditable]')) return;
		if (document.querySelector('dialog[open]')) return;
		if (mobile) return;
		collapsed = !collapsed;
	}
</script>

<svelte:window {onkeydown} />

{#if mobile && shell.variant === 'A'}
	<div class="min-h-[calc(100dvh-var(--nav-h)-var(--tab-h,0px))] bg-gray-50 pb-20">
		<div class="overflow-x-auto">{@render children()}</div>
	</div>
	<button
		onclick={() => (collapsed = false)}
		class="fixed right-3 bottom-[calc(var(--tab-h,0px)+0.75rem)] z-10 flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-lg"
		><svg viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.5"
			><path d="M2 4h12M2 8h12M2 12h8" /></svg
		>Browse</button
	>
	{#if !collapsed}
		<button
			class="fixed inset-0 z-40 bg-black/30"
			aria-label="Close list"
			onclick={() => (collapsed = true)}
		></button>
		<div
			class="fixed inset-x-0 bottom-0 z-40 h-[80dvh] overflow-hidden rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-xl"
		>
			<div class="mx-auto mt-2 h-1 w-10 rounded-full bg-gray-300"></div>
			<div class="h-[calc(100%-0.75rem)]">{@render pane()}</div>
		</div>
	{/if}
{:else if mobile && shell.variant === 'B'}
	<div class="min-h-[calc(100dvh-var(--nav-h))] bg-gray-50">
		<button
			onclick={() => (collapsed = false)}
			class="sticky top-[var(--nav-h)] z-10 flex w-full items-center gap-2 border-b bg-white/95 px-4 py-2 text-left text-sm text-gray-600 backdrop-blur"
			><svg viewBox="0 0 16 16" class="size-4" fill="none" stroke="currentColor" stroke-width="1.5"
				><rect x="2" y="2.5" width="12" height="11" rx="2" /><path d="M6 2.5v11" /></svg
			>Show list</button
		>
		<div class="overflow-x-auto">{@render children()}</div>
	</div>
	{#if !collapsed}
		<button
			class="fixed inset-0 z-40 bg-black/30"
			aria-label="Close list"
			onclick={() => (collapsed = true)}
		></button>
		<div class="fixed inset-y-0 left-0 z-40 w-[88vw] max-w-sm overflow-hidden bg-white shadow-xl">
			{@render pane()}
		</div>
	{/if}
{:else if mobile}
	<div class="bg-gray-50">
		{#if collapsed}
			<button
				onclick={() => (collapsed = false)}
				class="flex w-full items-center justify-between border-b bg-white px-4 py-2.5 text-sm font-medium"
				>Show list <span aria-hidden="true">▾</span></button
			>
		{:else}
			<div class="max-h-[55dvh] overflow-y-auto border-b bg-white">{@render pane()}</div>
		{/if}
		<div class="overflow-x-auto">{@render children()}</div>
	</div>
{:else}
<div
	class="grid h-[calc(100vh-var(--nav-h))] overflow-hidden transition-[grid-template-columns] duration-200"
	style="grid-template-columns: {collapsed ? '3rem' : width} minmax(0, 1fr)"
>
	<div class="min-h-0 overflow-hidden">{@render pane()}</div>
	<div class="min-h-0 overflow-y-auto bg-gray-50">{@render children()}</div>
</div>
{/if}
