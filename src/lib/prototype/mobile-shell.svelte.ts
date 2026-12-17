// PROTOTYPE (throwaway): which mobile shell variant is showing. Three variants of the app shell
// and the SplitPane below the `lg` / `md` breakpoints, switchable via `?variant=A|B|C` on any
// route or the floating switcher. Remembered on this browser so it survives navigation.
// Question: "What should Perancial look like on a phone?" Delete once a variant wins.

export const VARIANTS = [
	{ key: 'A', name: 'Bottom tabs + sheet' },
	{ key: 'B', name: 'Hamburger drawer' },
	{ key: 'C', name: 'Scroll tabs + stacked' }
] as const;
export type VariantKey = (typeof VARIANTS)[number]['key'];

const KEY = 'perancial.prototype.shell';
const valid = (v: string | null): v is VariantKey => VARIANTS.some((x) => x.key === v);

function read(): VariantKey {
	try {
		const v = localStorage.getItem(KEY);
		return valid(v) ? v : 'A';
	} catch {
		return 'A';
	}
}

class Shell {
	variant = $state<VariantKey>(read());
	set(v: string | null) {
		if (!valid(v)) return;
		this.variant = v;
		try {
			localStorage.setItem(KEY, v);
		} catch {
			/* not remembered */
		}
	}
}
export const shell = new Shell();

/** The app's sections, in nav order. `primary` ones get a bottom tab in variant A. */
export const SECTIONS = [
	{ href: '/', match: '/accounts', label: 'Accounts', icon: 'accounts', primary: true },
	{ href: '/transactions', match: '/transactions', label: 'Journal', icon: 'journal', primary: true },
	{ href: '/scheduled', match: '/scheduled', label: 'Scheduled', icon: 'scheduled', primary: false },
	{ href: '/installments', match: '/installments', label: 'Installments', icon: 'installments', primary: false },
	{ href: '/forecast', match: '/forecast', label: 'Forecast', icon: 'forecast', primary: true },
	{ href: '/persons', match: '/persons', label: 'Persons', icon: 'persons', primary: false },
	{ href: '/settings', match: '/settings', label: 'Settings', icon: 'settings', primary: false }
] as const;

export const ICONS: Record<string, string> = {
	accounts: 'M3 7h18M3 12h18M3 17h18M7 3v18',
	journal: 'M4 4h12l4 4v12H4zM8 10h8M8 14h8M8 18h5',
	scheduled: 'M4 6h16v14H4zM4 10h16M9 3v4M15 3v4',
	installments: 'M3 6h18v12H3zM3 10h18M7 15h3',
	forecast: 'M3 19l5-6 4 3 8-10M15 6h5v5',
	persons: 'M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
	settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19 12l2-1-1-3-2 .2-1.3-1.3.2-2-3-1-1 2h-1.8l-1-2-3 1 .2 2L6 8.2 4 8l-1 3 2 1v1.8l-2 1 1 3 2-.2 1.3 1.3-.2 2 3 1 1-2h1.8l1 2 3-1-.2-2 1.3-1.3 2 .2 1-3-2-1z',
	more: 'M5 12h.01M12 12h.01M19 12h.01',
	menu: 'M4 6h16M4 12h16M4 18h16',
	plus: 'M12 5v14M5 12h14'
};
