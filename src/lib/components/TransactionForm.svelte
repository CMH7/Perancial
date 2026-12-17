<script lang="ts">
	// The Transaction form: new, edit, and "Copy from". Rules and arithmetic come from the domain
	// module; this component only shows them and collects input.
	import {
		ACCOUNT_TYPE_GUIDE,
		accountChoices,
		canBillLater,
		duplicateDraft,
		evaluateDraft,
		formatAmount,
		normalizeTag,
		planSaveTransaction,
		prefillPersons,
		today,
		withLinkedPersons,
		type ChartWrite,
		type DraftLine,
		type LineSide,
		type PaidLink,
		type Transaction,
		type TransactionDraft
	} from '#lib/domain/index.ts';
	import { accountItems } from '#lib/account-items.svelte.ts';
	import { ledger } from '#lib/ledger.svelte.ts';
	import AccountPicker from './AccountPicker.svelte';
	import PersonPicker from './PersonPicker.svelte';
	import { KIND } from './kind.ts';
	import { SvelteSet } from 'svelte/reactivity';
	import type { Snippet } from 'svelte';

	let {
		initial,
		existing,
		pays,
		onsaved,
		oncancel,
		extra,
		extraWrites,
		extraBlocked = false
	}: {
		initial: TransactionDraft;
		/** The Transaction being edited; absent for a new one. */
		existing?: Transaction;
		/** The occurrence a new Transaction pays (Record). */
		pays?: PaidLink;
		onsaved: (id: string) => void;
		/** Shows a Cancel button beside Save. */
		oncancel?: () => void;
		/** More of the form, shown above Save (Record's planned charges). */
		extra?: Snippet;
		/** Writes saved together with this Transaction (its `id`), all or none. */
		extraWrites?: (at: { now: Date; today: string; id: string }) => ChartWrite[];
		/** The extra part has an error, so Save waits. */
		extraBlocked?: boolean;
	} = $props();

	// svelte-ignore state_referenced_locally
	let draft = $state<TransactionDraft>(structuredClone(initial));
	let tagText = $state('');
	let copyFrom = $state('');
	let saving = $state(false);
	let saveError = $state('');
	/** Fields and lines the user has touched; their errors show from then on. */
	const touched = new SvelteSet<string>();
	const touch = (key: string) => touched.add(key);

	const chart = $derived(ledger.chart);
	const todayIso = today();
	const ev = $derived(evaluateDraft(chart, draft, { today: todayIso, existing }));
	const errorAt = $derived(new Map(ev.errors.map((e) => [e.at, e.message])));
	const shown = (at: string) => {
		const [field, index] = at.split('.');
		return touched.has(index === undefined ? field : `${field}.${index}`)
			? errorAt.get(at)
			: undefined;
	};

	// Leaf Accounts by Account Type, as full paths with today's Balance. Archived ones only when
	// this Transaction uses them.
	const kept = $derived(new Set(existing?.entries.map((e) => e.accountId)));
	const groups = $derived(
		ACCOUNT_TYPE_GUIDE.filter((g) => g.type !== 'equity').map((g) => ({
			...g,
			options: accountChoices(chart, g.type, { today: todayIso, kept })
		}))
	);
	const itemsOf = (list: typeof groups) =>
		accountItems.for(list.flatMap((g) => g.options.map((o) => o.id)));
	const allItems = $derived(itemsOf(groups));
	const expenseItems = $derived(itemsOf(groups.filter((g) => g.type === 'expense')));

	const pastTransactions = $derived(
		ledger.transactions
			.filter((t) => t.origin === 'normal')
			.toSorted((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || +b.createdAt - +a.createdAt)
	);
	const knownTags = $derived(
		[...new Set(ledger.transactions.flatMap((t) => t.tags))]
			.filter((t) => !draft.tags.includes(t))
			.sort()
	);

	// Persons: a new Transaction gets the Persons its linked Accounts suggest, except ones the
	// owner removed. An edit keeps exactly what was saved.
	let dismissed = $state<{ from: string[]; to: string[] }>({ from: [], to: [] });
	const sideAccounts = $derived({
		from: draft.from.map((l) => l.accountId).filter(Boolean),
		to: draft.to.map((l) => l.accountId).filter(Boolean)
	});
	const linked = $derived(prefillPersons(chart, sideAccounts));
	const same = (a: string[] | undefined, b: string[]) =>
		(a ?? []).length === b.length && b.every((x, i) => a?.[i] === x);
	$effect(() => {
		if (existing) return;
		const next = withLinkedPersons(
			chart,
			sideAccounts,
			{ from: draft.fromPersons ?? [], to: draft.toPersons ?? [] },
			dismissed
		);
		if (!same(draft.fromPersons, next.from)) draft.fromPersons = next.from;
		if (!same(draft.toPersons, next.to)) draft.toPersons = next.to;
	});
	const dismiss = (side: 'from' | 'to') => (id: string) => {
		if (!dismissed[side].includes(id)) dismissed[side] = [...dismissed[side], id];
	};

	function copy() {
		const tx = ledger.transactions.find((t) => t.id === copyFrom);
		copyFrom = '';
		if (!tx) return;
		draft = duplicateDraft(tx, { today: todayIso });
		dismissed = { from: [], to: [] };
		touched.clear();
	}

	function addTag() {
		for (const part of tagText.split(',')) {
			const tag = normalizeTag(part);
			if (tag && !draft.tags.includes(tag)) draft.tags.push(tag);
		}
		tagText = '';
	}

	const placeholder = (side: LineSide, index: number) =>
		ev.filled?.side === side && ev.filled.index === index
			? formatAmount(ev.filled.amount).replace('₱', '')
			: '0.00';
	const isFilled = (side: LineSide, index: number) =>
		ev.filled?.side === side && ev.filled.index === index;
	const blank = (): DraftLine => ({ accountId: '', amount: '' });

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		if (ev.errors.length) return;
		saving = true;
		saveError = '';
		try {
			const id = existing?.id ?? ledger.newTransactionId();
			const now = new Date();
			await ledger.commit([
				...planSaveTransaction(chart, draft, { id, now, today: todayIso, existing, pays }),
				...(extraWrites?.({ now, today: todayIso, id }) ?? [])
			]);
			onsaved(id);
		} catch (err) {
			saveError = `Could not save: ${(err as Error).message}`;
		} finally {
			saving = false;
		}
	}
</script>

{#snippet accountSelect(side: LineSide, index: number, line: DraftLine, items = allItems)}
	<AccountPicker
		bind:value={line.accountId}
		{items}
		onchange={() => touch(`${side}.${index}`)}
		class="flex-1"
	/>
{/snippet}

{#snippet amountInput(side: LineSide, index: number, line: DraftLine)}
	<input
		bind:value={line.amount}
		oninput={() => touch(`${side}.${index}`)}
		inputmode="decimal"
		placeholder={placeholder(side, index)}
		aria-label="Amount"
		class="w-28 shrink-0 rounded border-gray-300 text-right text-sm tabular-nums sm:w-32 {isFilled(
			side,
			index
		)
			? 'bg-amber-50 placeholder:text-amber-700'
			: ''}"
	/>
{/snippet}

{#snippet lineErrors(side: LineSide, index: number)}
	{#each ['account', 'amount'] as part (part)}
		{@const message = shown(`${side}.${index}.${part}`)}
		{#if message}<p class="-mt-1 mb-2 text-xs text-red-600">{message}</p>{/if}
	{/each}
{/snippet}

{#snippet column(side: 'from' | 'to', label: string, lines: DraftLine[])}
	<section>
		<h2 class="mb-2 text-xs font-semibold text-gray-500 uppercase">{label}</h2>
		{#each lines as line, i (i)}
			<div class="mb-2 flex gap-2">
				{@render accountSelect(side, i, line)}
				{@render amountInput(side, i, line)}
				{#if lines.length > 1}
					<button
						type="button"
						class="px-1 text-gray-400 hover:text-red-600"
						aria-label="Remove line"
						onclick={() => lines.splice(i, 1)}>✕</button
					>
				{/if}
			</div>
			{@render lineErrors(side, i)}
		{/each}
		<button
			type="button"
			class="text-sm text-sky-700 hover:underline"
			onclick={() => lines.push(blank())}
			>+ another {side === 'from' ? 'source' : 'destination'}</button
		>
	</section>
{/snippet}

<form onsubmit={submit} class="space-y-4 text-sm" novalidate>
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<h1 class="text-2xl font-semibold tracking-tight">
				{existing ? 'Edit Transaction' : 'New Transaction'}
			</h1>
			{#if ev.kind}
				<span class="rounded-full px-2 py-0.5 text-xs font-medium {KIND[ev.kind].style}"
					>{KIND[ev.kind].label}</span
				>
			{/if}
		</div>
		<select
			bind:value={copyFrom}
			onchange={copy}
			aria-label="Copy from a past Transaction"
			class="w-full rounded-md border-gray-300 py-1 text-sm sm:w-auto sm:max-w-xs"
		>
			<option value="">Copy from a past Transaction…</option>
			{#each pastTransactions as t (t.id)}
				<option value={t.id}
					>{t.date} · {t.description} · {formatAmount(
						t.entries.reduce((s, e) => s + Math.max(e.amount, 0), 0)
					)}</option
				>
			{/each}
		</select>
	</div>

	<section class="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-[11rem_1fr]">
		<label>
			<span class="mb-1 block text-xs font-semibold text-gray-500 uppercase">Date</span>
			<input
				type="date"
				bind:value={draft.date}
				max={todayIso}
				onchange={() => touch('date')}
				class="w-full rounded border-gray-300 text-sm"
			/>
			{#if shown('date')}<span class="text-xs text-red-600">{shown('date')}</span>{/if}
		</label>
		<label>
			<span class="mb-1 block text-xs font-semibold text-gray-500 uppercase">Description</span>
			<input
				bind:value={draft.description}
				oninput={() => touch('description')}
				placeholder="Description"
				maxlength="200"
				class="w-full rounded border-gray-300 text-sm"
			/>
			{#if shown('description')}<span class="text-xs text-red-600">{shown('description')}</span
				>{/if}
		</label>
	</section>

	<section class="space-y-4 rounded-xl border bg-white p-4">
		<div class="grid gap-6 md:grid-cols-2">
			{@render column('from', 'From', draft.from)}
			{@render column('to', 'To', draft.to)}
		</div>

		{#if canBillLater(chart, draft) || draft.billOn}
			<label class="block text-sm">
				<span class="text-xs font-semibold text-gray-500 uppercase">Bill on</span>
				<span class="text-xs text-gray-500">
					(optional) the payment after this day bills it (a charge or a refund); blank bills it from
					its date</span
				>
				<input
					type="date"
					value={draft.billOn ?? ''}
					min={draft.date}
					onchange={(e) => {
						draft.billOn = e.currentTarget.value || null;
						touch('billOn');
					}}
					class="mt-1 block w-44 rounded border-gray-300 text-sm"
				/>
				{#if shown('billOn')}<span class="text-xs text-red-600">{shown('billOn')}</span>{/if}
			</label>
		{/if}

		<div class="border-t pt-3">
			<h2 class="mb-2 text-xs font-semibold text-gray-500 uppercase">Fees</h2>
			{#each draft.fees as fee, i (i)}
				<div class="mb-2 flex flex-wrap gap-2">
					<select
						bind:value={fee.mode}
						class="w-full rounded border-gray-300 py-1 text-sm sm:w-auto"
						aria-label="Fee type"
					>
						<option value="additional">Additional (on top of From)</option>
						<option value="less">Less (taken out of To)</option>
					</select>
					{@render accountSelect('fees', i, fee, expenseItems)}
					{@render amountInput('fees', i, fee)}
					<button
						type="button"
						class="px-1 text-gray-400 hover:text-red-600"
						aria-label="Remove fee"
						onclick={() => draft.fees.splice(i, 1)}>✕</button
					>
				</div>
				{@render lineErrors('fees', i)}
			{/each}
			<button
				type="button"
				class="text-sm text-sky-700 hover:underline"
				onclick={() => draft.fees.push({ ...blank(), mode: 'additional' })}>+ fee</button
			>
		</div>

		<div class="flex flex-wrap items-baseline justify-between gap-2 border-t pt-3 text-gray-600">
			<p class="text-xs">Leave one amount blank and it fills with what is left (amber).</p>
			<p class="tabular-nums">
				From {formatAmount(ev.fromTotal)} · To {formatAmount(ev.toTotal)}
				{#if ev.uncovered > 0}
					<span class="block text-right text-xs text-amber-700"
						>{formatAmount(ev.uncovered)} not covered by From yet</span
					>
				{:else if ev.uncovered < 0}
					<span class="block text-right text-xs text-amber-700"
						>From is {formatAmount(-ev.uncovered)} more than To</span
					>
				{/if}
				{#if errorAt.get('total') && (touched.size > 0 || existing)}
					<span class="block text-right text-xs text-red-600">{errorAt.get('total')}</span>
				{/if}
			</p>
		</div>
	</section>

	<section class="space-y-2 rounded-xl border bg-white p-4" aria-label="Persons">
		<PersonPicker
			label="From"
			bind:value={() => draft.fromPersons ?? [], (v) => (draft.fromPersons = v)}
			linked={linked.from}
			onremove={dismiss('from')}
		/>
		<PersonPicker
			label="To"
			bind:value={() => draft.toPersons ?? [], (v) => (draft.toPersons = v)}
			linked={linked.to}
			onremove={dismiss('to')}
		/>
		<p class="text-xs text-gray-500">
			Who sent and who received it. Optional; leave blank when only you are involved.
		</p>
	</section>

	<section class="space-y-3 rounded-xl border bg-white p-4">
		<div class="flex flex-wrap items-center gap-2">
			{#each draft.tags as tag, i (tag)}
				<span class="flex items-center gap-1 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-700"
					>#{tag}<button
						type="button"
						class="text-gray-400 hover:text-red-600"
						aria-label="Remove tag {tag}"
						onclick={() => draft.tags.splice(i, 1)}>✕</button
					></span
				>
			{/each}
			<input
				bind:value={tagText}
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ',') {
						e.preventDefault();
						addTag();
					}
				}}
				onblur={addTag}
				list="known-tags"
				placeholder="Add tag"
				class="w-40 rounded border-gray-300 py-1 text-sm"
			/>
			<datalist id="known-tags">
				{#each knownTags as tag (tag)}<option value={tag}></option>{/each}
			</datalist>
			<label class="ml-auto flex items-center gap-2">
				<input
					type="checkbox"
					checked={draft.status === 'pending'}
					onchange={(e) => (draft.status = e.currentTarget.checked ? 'pending' : 'cleared')}
				/>
				Pending
			</label>
		</div>

		<label class="block">
			<span class="sr-only">Note</span>
			<textarea
				bind:value={draft.note}
				oninput={() => touch('note')}
				placeholder="Note (optional)"
				rows="3"
				class="w-full rounded border-gray-300 text-sm"></textarea>
			{#if shown('note')}<span class="text-xs text-red-600">{shown('note')}</span>{/if}
		</label>
	</section>

	{@render extra?.()}

	<!-- On phones the buttons stick to the bottom of the screen (above the tab bar, if any). -->
	<div
		class="flex flex-wrap items-center justify-end gap-2 border-t pt-4 max-sm:sticky max-sm:bottom-[var(--tab-h,0px)] max-sm:z-10 max-sm:-mx-4 max-sm:bg-white max-sm:px-4 max-sm:pb-3"
	>
		{#if saveError}<p class="mr-auto text-red-600 max-sm:w-full">{saveError}</p>{/if}
		{#if oncancel}
			<button
				type="button"
				onclick={oncancel}
				class="rounded-md border border-gray-300 bg-white px-4 py-2 hover:bg-gray-50 max-sm:flex-1"
				>Cancel</button
			>
		{/if}
		<button
			disabled={ev.errors.length > 0 || extraBlocked || saving}
			class="rounded-md bg-gray-900 px-5 py-2 font-medium text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40 max-sm:flex-1"
			>{saving ? 'Saving…' : existing ? 'Save changes' : 'Save'}</button
		>
	</div>
</form>
