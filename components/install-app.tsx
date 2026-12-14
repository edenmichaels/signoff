"use client";

import { Download, Smartphone, X } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { getHintStorage, hideHint, isHintHidden } from "@/lib/hint-storage";
import { installSteps, installWay, type InstallWay } from "@/lib/pwa/install";

/** Chrome/Edge/Android's own install box, which the browser offers once per page load. */
type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let saved: InstallPromptEvent | null = null;
let installedNow = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    // Keep the browser's box for our own button instead of its mini bar.
    e.preventDefault();
    saved = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    saved = null;
    installedNow = true;
    notify();
  });
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    media.removeEventListener("change", onChange);
  };
}

function currentWay(): InstallWay {
  const standalone =
    installedNow || window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return installWay({ userAgent: navigator.userAgent, standalone, hasPrompt: saved !== null, touchPoints: navigator.maxTouchPoints });
}

/** How this device installs SignOff. Null on the server, before the page has loaded. */
function useInstallWay(): InstallWay | null {
  return useSyncExternalStore(subscribe, currentWay, () => null);
}

/** Keeps the browser's install offer from the first page so later pages can use it. Render once, in the app layout. */
export function InstallOfferKeeper() {
  useInstallWay();
  return null;
}

function InstallSteps({ way }: { way: InstallWay }) {
  const [pending, setPending] = useState(false);
  if (way === "prompt") {
    return (
      <button
        type="button"
        className="btn-primary gap-2 self-start"
        disabled={pending}
        onClick={async () => {
          if (!saved) return;
          setPending(true);
          const offer = saved;
          await offer.prompt();
          await offer.userChoice;
          saved = null;
          setPending(false);
          notify();
        }}
      >
        <Download size={18} aria-hidden />
        Install SignOff
      </button>
    );
  }
  return (
    <ol className="list-decimal pl-5">
      {installSteps(way).map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

/** Help page section: how to put SignOff on this phone. */
export function InstallHelp() {
  const way = useInstallWay();
  if (way === null) return <p className="text-muted">Checking this device…</p>;
  if (way === "installed") return <p>SignOff is already installed on this device. Open it from its icon.</p>;
  return (
    <div className="flex flex-col gap-2">
      <p>Put SignOff on your phone&rsquo;s home screen. It opens full screen like any other app, and the jobs you&rsquo;ve opened still show with no signal.</p>
      <InstallSteps way={way} />
    </div>
  );
}

const CARD_ID = "install-app";

/** A small card on phones, until it's installed or hidden with ×. */
export function InstallCard() {
  const way = useInstallWay();
  const hidden = useSyncExternalStore(
    () => () => {},
    () => isHintHidden(getHintStorage(), CARD_ID),
    () => true,
  );
  const [dismissed, setDismissed] = useState(false);
  if (!way || way === "installed" || way === "desktop" || hidden || dismissed) return null;
  return (
    <section aria-label="Install SignOff" className="card flex flex-col gap-2 border-accent">
      <div className="flex items-start gap-2">
        <Smartphone size={22} aria-hidden className="mt-0.5 shrink-0 text-accent" />
        <p className="flex-1 font-semibold">Put SignOff on your home screen so it opens like an app.</p>
        <button
          type="button"
          aria-label="Hide this"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-stone-100 dark:hover:bg-stone-700"
          onClick={() => {
            hideHint(getHintStorage(), CARD_ID);
            setDismissed(true);
          }}
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <InstallSteps way={way} />
    </section>
  );
}
