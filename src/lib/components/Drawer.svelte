<script lang="ts">
	// A side drawer floating over the right of a page (the page keeps its width). On phones it
	// takes the whole width and can't be resized. Every drawer opens
	// at the same width, the New Transaction drawer's; drag its left edge (or focus it and use the
	// arrow keys) to resize, and every drawer follows, remembered on this browser. Esc, or a click
	// outside it, calls `onclose` (see overlays.svelte.ts).
	import type { Snippet } from 'svelte';
	import { openLayer } from '#lib/overlays.svelte.ts';

	let {
		onclose,
		label,
		children
	}: {
		onclose: () => void;
		/** Accessible name of the drawer. */
		label?: string;
		children: Snippet;
	} = $props();

	let el = $state<HTMLElement>();
	$effect(() => openLayer({ kind: 'drawer', close: () => onclose(), el: () => el }));

	const MIN = 320;
	const max = () => Math.max(MIN, Math.round(window.innerWidth * 0.8));
	const clamp = (w: number) => Math.min(max(), Math.max(MIN, Math.round(w)));
	/** The New Transaction drawer's width: the one every drawer shares. */
	const initial = 640;
	const key = 'perancial.drawer.width';
	/** Where the New Transaction drawer kept its width before all drawers shared one. */
	const legacyKey = 'perancial.drawer.new-transaction';

	function stored(): number | null {
		try {
			const v = Number(localStorage.getItem(key) ?? localStorage.getItem(legacyKey));
			return v > 0 ? v : null;
		} catch {
			return null;
		}
	}
	let width = $state(clamp(stored() ?? initial));
	function remember() {
		try {
			localStorage.setItem(key, String(width));
		} catch {
			// Private windows can refuse storage; the width just isn't remembered.
		}
	}

	let dragging = $state(false);
	function down(e: PointerEvent) {
		e.preventDefault();
		dragging = true;
		const startX = e.clientX;
		const startW = width;
		const handle = e.currentTarget as HTMLElement;
		handle.setPointerCapture(e.pointerId);
		const move = (m: PointerEvent) => (width = clamp(startW + startX - m.clientX));
		const up = () => {
			dragging = false;
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', up);
			handle.removeEventListener('pointercancel', up);
			remember();
		};
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', up);
		handle.addEventListener('pointercancel', up);
	}
	function key_(e: KeyboardEvent) {
		const step = e.shiftKey ? 96 : 32;
		if (e.key === 'ArrowLeft') width = clamp(width + step);
		else if (e.key === 'ArrowRight') width = clamp(width - step);
		else if (e.key === 'Home') width = clamp(initial);
		else return;
		e.preventDefault();
		remember();
	}
</script>

<svelte:window onresize={() => (width = clamp(width))} />

<div
	bind:this={el}
	role="complementary"
	aria-label={label}
	class="fixed inset-y-0 right-0 z-40 border-l bg-white shadow-2xl max-sm:w-full! {dragging
		? 'select-none'
		: ''}"
	style:width="{width}px"
	style:--tab-h="0px"
>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		role="separator"
		aria-orientation="vertical"
		aria-label="Resize panel"
		aria-valuenow={width}
		aria-valuemin={MIN}
		tabindex="0"
		title="Drag to resize"
		class="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize hover:bg-sky-300 focus:bg-sky-400 focus:outline-none max-sm:hidden {dragging
			? 'bg-sky-400'
			: ''}"
		onpointerdown={down}
		onkeydown={key_}
		ondblclick={() => {
			width = clamp(initial);
			remember();
		}}
	></div>
	<div class="h-full overflow-y-auto p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-6">
		{@render children()}
	</div>
</div>
