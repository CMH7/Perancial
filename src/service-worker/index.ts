// Makes Perancial installable and lets it open without a connection. Each build caches the app
// shell (the one SPA page every route serves, fetched as `/`), its hashed build files and the
// static files. Navigations try the network first and fall back to the cached shell. Firebase
// traffic goes to other origins and is never touched: Firestore keeps its own data.
import { self } from '$app/service-worker';
import { version } from '$app/env';
import { assets, immutable } from '$app/manifest';

const CACHE = `perancial-${version}`;
// Responses may `Vary: Origin`; a module script asks with an Origin header the precache didn't send.
const MATCH: CacheQueryOptions = { ignoreVary: true };
const SHELL = '/';
const PRECACHE = [SHELL, ...immutable.map((f) => f.path), ...assets.map((f) => f.path)];
const IMMUTABLE = new Set(immutable.map((f) => new URL(f.path, self.location.href).pathname));

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE)
			// Cache what loads rather than fail the whole install on one missing file.
			.then((cache) => Promise.allSettled(PRECACHE.map((path) => cache.add(path))))
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;
	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;

	if (IMMUTABLE.has(url.pathname)) {
		event.respondWith(caches.match(request, MATCH).then((hit) => hit ?? fetch(request)));
		return;
	}
	event.respondWith(
		fetch(request).catch(async () => {
			const hit = await caches.match(request, MATCH);
			if (hit) return hit;
			if (request.mode === 'navigate') {
				const shell = await caches.match(SHELL, MATCH);
				if (shell) return shell;
			}
			return Response.error();
		})
	);
});
