/*
 * SignOff offline support (read-only). Keeps a copy of the jobs list and job pages an installer has opened,
 * plus Next's build files, so they still open with no signal. Nothing else is stored: no customer approval
 * pages, no API calls, no logins, no form posts, nothing from another website (so no signed file links).
 * The rules below repeat lib/offline/cache-rules.ts; tests/unit/offline/cache-rules.test.ts checks both match.
 * Saved pages are wiped on sign out (postMessage { type: "clear" }) and whenever the login page is requested.
 */

const CACHE_PREFIX = "signoff-offline-";
const CACHE_VERSION = 1;
const PAGE_CACHE = `${CACHE_PREFIX}pages-v${CACHE_VERSION}`;
const STATIC_CACHE = `${CACHE_PREFIX}static-v${CACHE_VERSION}`;
const SAVED_AT_HEADER = "X-SignOff-Saved-At";
const MAX_PAGES = 60;
const MAX_STATIC_FILES = 400;
/* A page opened inside the app (no full reload) is fetched again to save it, at most once a minute. */
const RESAVE_AFTER_MS = 60 * 1000;

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const JOB_PAGE = new RegExp(`^/jobs(?:/${UUID})?/?$`, "i");

function isCacheablePagePath(pathname) {
  return JOB_PAGE.test(pathname);
}

function classifyRequest({ method, url, origin, mode }) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return "ignore";
  }
  if (parsed.origin !== origin) return "ignore";
  if (parsed.pathname === "/login" || parsed.pathname.startsWith("/login/") || parsed.pathname.startsWith("/auth/callback")) return "clear";
  if (method !== "GET") return "ignore";
  if (parsed.pathname.startsWith("/_next/static/")) return "static";
  if (mode === "navigate" && isCacheablePagePath(parsed.pathname)) return "page";
  return "ignore";
}

function isStorableResponse({ ok, status, type, redirected, contentType }) {
  return ok && status === 200 && type === "basic" && !redirected && (contentType || "").startsWith("text/html");
}

/* Pages that were just answered from the saved copy, so the page can show the grey bar. */
const servedFromCache = new Set();
/* Goes up on every clear, so a page download that finishes after sign out is not saved. */
let clearGeneration = 0;

const OFFLINE_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline - SignOff</title>
<style>body{font-family:system-ui,sans-serif;background:#fafaf7;color:#1c1917;margin:0;padding:2rem 1rem;line-height:1.5}main{max-width:32rem;margin:0 auto}a{color:#9a3412;font-weight:600}</style></head>
<body><main><h1>No signal</h1><p>This page wasn't saved on this phone, so it can't open offline.</p><p>Jobs you opened while online are saved. Try the <a href="/jobs">jobs list</a>, or reload when you have signal.</p></main></body></html>`;

async function clearSavedData() {
  clearGeneration += 1;
  servedFromCache.clear();
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name)));
}

async function trimCache(cache, max) {
  const keys = await cache.keys();
  const extra = keys.length - max;
  for (let i = 0; i < extra; i += 1) await cache.delete(keys[i]);
}

async function savePage(url, response, generation) {
  const headers = new Headers(response.headers);
  headers.set(SAVED_AT_HEADER, new Date().toISOString());
  headers.delete("Vary");
  const body = await response.blob();
  if (generation !== clearGeneration) return;
  const cache = await caches.open(PAGE_CACHE);
  await cache.put(url, new Response(body, { status: response.status, statusText: response.statusText, headers }));
  await trimCache(cache, MAX_PAGES);
}

async function findSavedPage(url) {
  const cache = await caches.open(PAGE_CACHE);
  return (await cache.match(url, { ignoreVary: true })) || (await cache.match(url, { ignoreVary: true, ignoreSearch: true }));
}

async function pageResponse(event) {
  const request = event.request;
  const generation = clearGeneration;
  try {
    const response = await fetch(request);
    const storable = isStorableResponse({
      ok: response.ok,
      status: response.status,
      type: response.type,
      redirected: response.redirected,
      contentType: response.headers.get("Content-Type"),
    });
    if (storable) event.waitUntil(savePage(request.url, response.clone(), generation));
    servedFromCache.delete(request.url);
    return response;
  } catch {
    const saved = await findSavedPage(request.url);
    if (saved) {
      servedFromCache.add(request.url);
      return saved;
    }
    return new Response(OFFLINE_PAGE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }
}

async function saveStaticFile(cache, request, response) {
  if (response.ok && response.type === "basic") await cache.put(request, response);
  await trimCache(cache, MAX_STATIC_FILES);
}

async function staticResponse(event) {
  const cache = await caches.open(STATIC_CACHE);
  const saved = await cache.match(event.request);
  if (saved) return saved;
  const response = await fetch(event.request);
  event.waitUntil(saveStaticFile(cache, event.request, response.clone()));
  return response;
}

/* Build files the page loaded before this worker was in charge (first visit), sent by the page. */
async function saveStaticFiles(urls) {
  const cache = await caches.open(STATIC_CACHE);
  for (const url of urls.slice(0, 200)) {
    if (typeof url !== "string") continue;
    if (classifyRequest({ method: "GET", url, origin: self.location.origin, mode: "cors" }) !== "static") continue;
    if (await cache.match(url)) continue;
    try {
      const response = await fetch(url);
      if (response.ok && response.type === "basic") await cache.put(url, response);
    } catch {
      return;
    }
  }
  await trimCache(cache, MAX_STATIC_FILES);
}

/* Pages opened with in-app links don't pass through "fetch" as a page load, so the page asks for a copy. */
async function savePageCopy(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }
  if (parsed.origin !== self.location.origin || !isCacheablePagePath(parsed.pathname)) return;
  const saved = await findSavedPage(parsed.href);
  const savedAt = saved ? Date.parse(saved.headers.get(SAVED_AT_HEADER) || "") : NaN;
  if (Date.now() - savedAt < RESAVE_AFTER_MS) return;
  const generation = clearGeneration;
  try {
    const response = await fetch(parsed.href, { credentials: "same-origin", headers: { Accept: "text/html" } });
    const storable = isStorableResponse({
      ok: response.ok,
      status: response.status,
      type: response.type,
      redirected: response.redirected,
      contentType: response.headers.get("Content-Type"),
    });
    if (storable) await savePage(parsed.href, response, generation);
  } catch {
    // No signal: keep the copy we have.
  }
}

async function pageStatus(url) {
  const saved = await findSavedPage(url);
  return { fromCache: servedFromCache.has(url), savedAt: saved ? saved.headers.get(SAVED_AT_HEADER) : null };
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = [PAGE_CACHE, STATIC_CACHE];
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && !keep.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const kind = classifyRequest({ method: request.method, url: request.url, origin: self.location.origin, mode: request.mode });
  if (kind === "clear") event.waitUntil(clearSavedData());
  else if (kind === "page") event.respondWith(pageResponse(event));
  else if (kind === "static") event.respondWith(staticResponse(event));
});

self.addEventListener("message", (event) => {
  if (event.origin && event.origin !== self.location.origin) return;
  const data = event.data || {};
  const reply = (value) => event.ports[0] && event.ports[0].postMessage(value);
  if (data.type === "clear") {
    event.waitUntil(clearSavedData().then(() => reply({ cleared: true })));
  } else if (data.type === "status" && event.source && typeof event.source.url === "string") {
    const url = event.source.url.split("#")[0];
    event.waitUntil(pageStatus(url).then(reply));
  } else if (data.type === "save-page" && typeof data.url === "string") {
    event.waitUntil(savePageCopy(data.url));
  } else if (data.type === "save-static" && Array.isArray(data.urls)) {
    event.waitUntil(saveStaticFiles(data.urls));
  }
});
