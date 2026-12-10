"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { WifiOff } from "lucide-react";
import { OFFLINE_CACHE_PREFIX, isCacheablePagePath } from "@/lib/offline/cache-rules";
import { offlineBarText, parseSavedAt } from "@/lib/offline/saved-at";

const SW_URL = "/sw.js";
const enabled = process.env.NODE_ENV === "production";

function subscribeOnline(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Asks the service worker a question and waits (briefly) for its answer. */
function askWorker<T>(worker: ServiceWorker, message: object): Promise<T | null> {
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => resolve(null), 2000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data as T);
    };
    worker.postMessage(message, [channel.port2]);
  });
}

/**
 * Wipes the jobs saved for offline use on this device. Call it when someone signs out,
 * before the sign-out request is sent, so the next person on a shared phone can't see them.
 */
export async function clearOfflineCache(): Promise<void> {
  if (typeof window === "undefined") return;
  const worker = navigator.serviceWorker?.controller;
  const told = worker ? askWorker(worker, { type: "clear" }) : Promise.resolve(null);
  if ("caches" in window) {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith(OFFLINE_CACHE_PREFIX)).map((name) => caches.delete(name)));
  }
  await told;
}

/**
 * Lets installers open the jobs list and job pages they've already viewed with no signal (read-only),
 * and shows a grey bar when there's no signal or the page came from the saved copy.
 * Only runs in production builds so the dev server never serves stale pages.
 */
export function OfflineSupport() {
  const pathname = usePathname();
  const online = useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
  const [status, setStatus] = useState<{ fromCache: boolean; savedAt: Date | null }>({ fromCache: false, savedAt: null });

  useEffect(() => {
    if (!enabled || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(SW_URL, { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then((registration) => {
        // Build files loaded before the worker took charge (first visit) so the saved pages can still run.
        const files = performance
          .getEntriesByType("resource")
          .map((entry) => entry.name)
          .filter((url) => url.startsWith(`${location.origin}/_next/static/`));
        registration.active?.postMessage({ type: "save-static", urls: files });
      })
      .catch(() => {
        // Offline support is a bonus: if the browser refuses, the app still works online.
      });
  }, []);

  useEffect(() => {
    if (!enabled || !("serviceWorker" in navigator)) return;
    let cancelled = false;
    // What's on screen is as fresh as this page view, unless the worker says it came from the saved copy.
    const shownAt = new Date();
    navigator.serviceWorker.ready
      .then(async (registration) => {
        const worker = navigator.serviceWorker.controller ?? registration.active;
        if (!worker) return;
        if (navigator.onLine && isCacheablePagePath(pathname)) worker.postMessage({ type: "save-page", url: location.href });
        const reply = await askWorker<{ fromCache: boolean; savedAt: string | null }>(worker, { type: "status" });
        if (cancelled || !reply) return;
        setStatus(reply.fromCache ? { fromCache: true, savedAt: parseSavedAt(reply.savedAt) } : { fromCache: false, savedAt: shownAt });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const text = enabled ? offlineBarText({ online, fromCache: status.fromCache, savedAt: status.savedAt, now: new Date() }) : null;
  if (!text) return null;

  return (
    <div role="status" className="border-b border-line bg-stone-200 text-ink">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-sm font-semibold">
        <WifiOff size={18} aria-hidden="true" className="shrink-0" />
        <span>{text}</span>
        {online && status.fromCache ? (
          <button type="button" onClick={() => location.reload()} className="btn-secondary min-h-9 px-3 text-sm">
            Reload
          </button>
        ) : null}
      </div>
    </div>
  );
}
