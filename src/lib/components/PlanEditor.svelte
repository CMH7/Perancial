<script lang="ts">
	// The plan editor: the Transaction form's fields (amounts may be blank when they vary) plus the
	// repeat rule and when the plan ends. Checks come from the domain module.
	import {
		ACCOUNT_TYPE_GUIDE,
		evaluatePlanDraft,
		normalizeTag,
		prefillPersons,
		withLinkedPersons,
		type DraftLine,
		type LineSide,
		type PlanDraft,
		type RepeatRule
	} from '#lib/domain/index.ts';
	import { accountItems } from '#lib/account-items.svelte.ts';
	import { ledger } from '#lib/ledger.svelte.ts';
	import AccountPicker from './AccountPicker.svelte';
	import PersonPicker from './PersonPicker.svelte';
	import SectionPicker from './SectionPicker.svelte';

	let {
		initial,
		heading,
		ruleLocked = false,
		kept = new Set<string>(),
		notice = '',
		submitLabel = 'Save',
		prefill = false,
		onsubmit,
		oncancel
	}: {
		initial: PlanDraft;
		heading: string;
		/** From the Plans list the rule stays; it changes only from an occurrence. */
		ruleLocked?: boolean;
		/** Archived Accounts the plan already uses, still allowed. */
		kept?: ReadonlySet<string>;
		notice?: string;
		submitLabel?: string;
		/** A new plan: linked Accounts pre-fill their Persons. */
		prefill?: boolean;
		onsubmit: (draft: PlanDraft) => Promise<void>;
		/** Shows a Cancel button beside Save. */
		oncancel?: () => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let draft = $state<PlanDraft>(structuredClone(initial));
	let tagText = $state('');
	let saving = $state(false);
	let saveError = $state('');
	let tried = $state(false);

	const chart = $derived(ledger.chart);
	const ev = $derived(evaluatePlanDraft(chart, draft, { kept }));

	// Persons: on a new plan, linked Accounts add their Person unless the owner removed it.
	let dismissed = $state<{ from: string[]; to: string[] }>({ from: [], to: [] });
	const sideAccounts = $derived({
		from: draft.from.map((l) => l.accountId).filter(Boolean),
		to: draft.to.map((l) => l.accountId).filter(Boolean)
	});
	const linked = $derived(prefillPersons(chart, sideAccounts));
	const same = (a: string[] | undefined, b: string[]) =>
		(a ?? []).length === b.length && b.every((x, i) => a?.[i] === x);
	$effect(() => {
		if (!prefill) return;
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
	const errorAt = $derived(new Map(ev.errors.map((e) => [e.at, e.message])));
	const shown = (at: string) => (tried ? errorAt.get(at) : undefined);

	const groups = $derived(
		ACCOUNT_TYPE_GUIDE.filter((g) => g.type !== 'equity').map((g) => ({
			...g,
			options: ledger.accounts
				.filter(
					(a) =>
						a.type === g.type &&
						!a.system &&
						!chart.isGroup(a.id) &&
						(!a.archived || kept.has(a.id))
				)
				.map((a) => ({
					id: a.id,
					label: chart
						.path(a.id)
						.slice(1)
						.map((p) => p.name)
						.join(' › ')
				}))
				.sort((a, b) => a.label.localeCompare(b.label))
		}))
	);
	const itemsOf = (list: typeof groups) =>
		accountItems.for(list.flatMap((g) => g.options.map((o) => o.id)));
	const allItems = $derived(itemsOf(groups));
	const expenseItems = $derived(itemsOf(groups.filter((g) => g.type === 'expense')));
	const blank = (): DraftLine => ({ accountId: '', amount: '' });

	// Switching the rule type keeps the start date where it can.
	function setRuleType(type: RepeatRule['type']) {
		const start = draft.rule.type === 'once' ? draft.rule.date : draft.rule.start;
		draft.rule =
			type === 'once'
				? { type, date: start }
				: type === 'monthly'
					? { type, day: Number(start.slice(8)) || 1, start }
					: type === 'weekly'
						? { type, every: 1, start }
						: { type, start };
	}

	function addTag() {
		for (const part of tagText.split(',')) {
			const tag = normalizeTag(part);
			if (tag && !draft.tags.includes(tag)) draft.tags.push(tag);
		}
		tagText = '';
	}

	async function submit(e: SubmitEvent) {
		e.preventDefault();
		tried = true;
		if (ev.errors.length) return;
		saving = true;
		saveError = '';
		try {
			await onsubmit(draft);
		} catch (err) {
			saveError = `Could not save: ${(err as Error).message}`;
		} finally {
			saving = false;
		}
	}
</script>

{#snippet accountSelect(line: DraftLine, items = allItems)}
	<AccountPicker bind:value={line.accountId} {items} class="flex-1" />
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
				{@render accountSelect(line)}
				<input
					bind:value={line.amount}
					inputmode="decimal"
					placeholder="varies"
					aria-label="Amount"
					class="w-28 shrink-0 rounded border-gray-300 text-right text-sm tabular-nums sm:w-32"
				/>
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

<form onsubmit={submit} class="@container space-y-4 text-sm" novalidate>
	<h1 class="text-2xl font-semibold tracking-tight">{heading}</h1>
	{#if notice}<p class="rounded-lg bg-amber-50 p-3 text-amber-900">{notice}</p>{/if}

	<section class="grid gap-3 rounded-xl border bg-white p-4 @2xl:grid-cols-[minmax(0,1fr)_20rem]">
		<label class="block">
			<span class="mb-1 block text-xs font-semibold text-gray-500 uppercase">Description</span>
			<input
				bind:value={draft.description}
				placeholder="Description"
				maxlength="200"
				class="w-full rounded border-gray-300 text-sm"
			/>
			{#if shown('description')}<span class="text-xs text-red-600">{shown('description')}</span
				>{/if}
		</label>

		<div>
			<SectionPicker value={draft.section} onchange={(id) => (draft.section = id)} />
		</div>
	</section>

	<section class="space-y-4 rounded-xl border bg-white p-4">
		<!-- Side by side only when the form itself is wide (it also sits in narrow drawers). -->
		<div class="grid gap-6 @2xl:grid-cols-2">
			{@render column('from', 'From', draft.from)}
			{@render column('to', 'To', draft.to)}
		</div>

		<div class="border-t pt-3">
			<h2 class="mb-2 text-xs font-semibold text-gray-500 uppercase">Fees</h2>
			{#each draft.fees as fee, i (i)}
				<div class="mb-2 flex flex-wrap gap-2">
					<select
						bind:value={fee.mode}
						class="rounded border-gray-300 py-1 text-sm"
						aria-label="Fee type"
					>
						<option value="additional">Additional (on top of From)</option>
						<option value="less">Less (taken out of To)</option>
					</select>
					{@render accountSelect(fee, expenseItems)}
					<input
						bind:value={fee.amount}
						inputmode="decimal"
						placeholder="varies"
						aria-label="Amount"
						class="w-28 rounded border-gray-300 text-right text-sm"
					/>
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
		<p class="border-t pt-3 text-xs text-gray-500">
			Leave an amount blank when it varies; you fill it in per occurrence or when recording.
		</p>
		{#if shown('total')}<p class="text-xs text-red-600">{shown('total')}</p>{/if}
	</section>

	<div class="grid gap-4 @2xl:grid-cols-2">
		<fieldset
			class="space-y-2 rounded-xl border bg-white p-4 [&>legend+*]:clear-both"
			disabled={ruleLocked}
		>
			<legend class="float-left mb-2 w-full text-xs font-semibold text-gray-500 uppercase"
				>Repeats</legend
			>
			{#if ruleLocked}<p class="text-xs text-gray-500">
					To change the rule, edit from an occurrence and choose "This and all following".
				</p>{/if}
			<div class="flex flex-wrap items-center gap-2">
				<select
					value={draft.rule.type}
					onchange={(e) => setRuleType(e.currentTarget.value as RepeatRule['type'])}
					aria-label="Repeat rule"
					class="rounded border-gray-300 py-1 text-sm"
				>
					<option value="once">Once</option>
					<option value="cutoff">Every cut-off (15th and 30th)</option>
					<option value="monthly">Monthly</option>
					<option value="weekly">Every N weeks</option>
					<option value="yearly">Yearly</option>
				</select>
				{#if draft.rule.type === 'once'}
					<label
						>on <input
							type="date"
							bind:value={draft.rule.date}
							class="rounded border-gray-300 py-1 text-sm"
						/></label
					>
				{:else}
					{#if draft.rule.type === 'monthly'}
						<label
							>on day <input
								type="number"
								min="1"
								max="31"
								bind:value={draft.rule.day}
								class="w-16 rounded border-gray-300 py-1 text-sm"
							/></label
						>
					{:else if draft.rule.type === 'weekly'}
						<label
							>every <input
								type="number"
								min="1"
								max="52"
								bind:value={draft.rule.every}
								class="w-16 rounded border-gray-300 py-1 text-sm"
							/> weeks</label
						>
					{/if}
					<label
						>starting <input
							type="date"
							bind:value={draft.rule.start}
							class="rounded border-gray-300 py-1 text-sm"
						/></label
					>
				{/if}
			</div>
			{#if shown('rule')}<p class="text-xs text-red-600">{shown('rule')}</p>{/if}
		</fieldset>

		<fieldset
			class="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-4 [&>legend+*]:clear-both"
		>
			<legend class="float-left mb-2 w-full text-xs font-semibold text-gray-500 uppercase"
				>Ends</legend
			>
			<select
				value={draft.end.type}
				onchange={(e) => {
					const type = e.currentTarget.value;
					draft.end =
						type === 'on'
							? { type, date: '' }
							: type === 'after'
								? { type, count: 12 }
								: { type: 'never' };
				}}
				aria-label="Plan ends"
				class="rounded border-gray-300 py-1 text-sm"
			>
				<option value="never">Never</option>
				<option value="on">On a date</option>
				<option value="after">After a number of occurrences</option>
			</select>
			{#if draft.end.type === 'on'}
				<input
					type="date"
					bind:value={draft.end.date}
					aria-label="End date"
					class="rounded border-gray-300 py-1 text-sm"
				/>
			{:else if draft.end.type === 'after'}
				<input
					type="number"
					min="1"
					bind:value={draft.end.count}
					aria-label="Number of occurrences"
					class="w-20 rounded border-gray-300 py-1 text-sm"
				/>
			{/if}
			{#if shown('end')}<p class="w-full text-xs text-red-600">{shown('end')}</p>{/if}
		</fieldset>
	</div>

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
			Copied to each Transaction recorded from this plan. Optional.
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
				placeholder="Add tag"
				class="w-40 rounded border-gray-300 py-1 text-sm"
			/>
		</div>

		<textarea
			bind:value={draft.note}
			placeholder="Note (optional)"
			rows="2"
			class="w-full rounded border-gray-300 text-sm"></textarea>
	</section>

	<!-- On phones the buttons stick to the bottom of the screen (above the tab bar). -->
	<div
		class="flex flex-wrap items-center justify-end gap-2 border-t pt-4 max-sm:sticky max-sm:bottom-[var(--tab-h,0px)] max-sm:z-10 max-sm:-mx-4 max-sm:bg-white max-sm:px-4 max-sm:pb-3"
	>
		{#if saveError}<p class="mr-auto text-red-600 max-sm:w-full">{saveError}</p>{/if}
		{#if tried && ev.errors.length}<p class="mr-auto text-xs text-red-600">
				Fix the highlighted fields first.
			</p>{/if}
		{#if oncancel}
			<button
				type="button"
				onclick={oncancel}
				class="rounded-md border border-gray-300 bg-white px-4 py-2 hover:bg-gray-50 max-sm:flex-1"
				>Cancel</button
			>
		{/if}
		<button
			disabled={saving}
			class="rounded-md bg-gray-900 px-5 py-2 font-medium text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-40 max-sm:flex-1"
			>{saving ? 'Saving…' : submitLabel}</button
		>
	</div>
</form>
