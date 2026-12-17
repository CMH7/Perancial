<script lang="ts">
	// The list-and-detail shell the Accounts, Journal, Scheduled and Installments pages share: a left
	// pane beside the main area, filling the window under the nav bar, each scrolling on its own.
	// The pane collapses to a slim strip (its own toggle, or `[`), remembered per page on this
	// browser. The pane snippet draws both states; it reads `collapsed` to know which.
	//
	// On phones (below `md`) the main area takes the whole width and scrolls with the page, and the
	// pane opens as a bottom sheet from a floating Browse button. There `collapsed` means the sheet
	// is shut: it starts shut, isn't remembered, and going to another page shuts it.
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import { MediaQuery } from 'svelte/reactivity';
	import Sheet from './Sheet.svelte';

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

	// Private windows can refuse storage; the state just isn't remembered.
	try {
		// svelte-ignore state_referenced_locally
		collapsed = localStorage.getItem(storageKey) === '1';
	} catch {
		/* not remembered */
	}
	let wideCollapsed = collapsed;

	const phone = new MediaQuery('width < 48rem');
	// Crossing the breakpoint: shut the sheet, or bring back the wide layout's own state.
	$effect(() => {
		collapsed = phone.current ? true : wideCollapsed;
	});
	$effect(() => {
		void page.url.pathname;
		if (phone.current) collapsed = true;
	});

	$effect(() => {
		if (phone.current) return;
		wideCollapsed = collapsed;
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
		if (document.querySelector('dialog[open]') || phone.current) return;
		collapsed = !collapsed;
	}
</script>

<svelte:window {onkeydown} />

{#if phone.current}
	<div class="min-h-[calc(100dvh-var(--nav-h)-var(--tab-h,0px))] bg-gray-50 pb-16">
		<!-- Wide tables scroll sideways here instead of widening the page. -->
		<div class="overflow-x-auto">{@render children()}</div>
	</div>
	<button
		data-overlay-keep
		onclick={() => (collapsed = !collapsed)}
		aria-expanded={!collapsed}
		class="fixed right-3 bottom-[calc(var(--tab-h,0px)+0.75rem)] z-20 flex items-center gap-1.5 rounded-full border bg-white px-4 py-2 text-sm font-medium shadow-lg"
		><svg
			viewBox="0 0 16 16"
			class="size-4"
			fill="none"
			stroke="currentColor"
			stroke-width="1.5"
			aria-hidden="true"><path d="M2 4h12M2 8h12M2 12h8" /></svg
		>Browse</button
	>
	{#if !collapsed}
		<Sheet label="Browse" height="85dvh" onclose={() => (collapsed = true)}>
			{@render pane()}
		</Sheet>
	{/if}
{:else}
	<div
		class="grid h-[calc(100vh-var(--nav-h))] overflow-hidden transition-[grid-template-columns] duration-200"
		style="grid-template-columns: {collapsed ? '3rem' : width} minmax(0, 1fr)"
	>
		<div class="min-h-0 overflow-hidden">{@render pane()}</div>
		<div class="min-h-0 overflow-y-auto bg-gray-50">{@render children()}</div>
	</div>
{/if}
