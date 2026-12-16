"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { clearHiddenHints, getHintStorage, hideHint, isHintHidden, setShowAllTips, showsAllTips } from "@/lib/hint-storage";

/**
 * A small "?" button that shows a short explanation when tapped, clicked or pressed with the keyboard.
 * Toggletip, not a hover tooltip: hover doesn't exist on phones. Closes on Escape, on a tap elsewhere,
 * or on a second tap. Never put essential instructions only in a tip.
 * Only `essential` tips (money, scale, links, roles) show until the person turns on "Show all tips" in Help.
 */
export function HelpTip({ label, essential, children }: { label: string; essential?: boolean; children: ReactNode }) {
  const allTips = useShowAllTips();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLSpanElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!wrapperRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Nudge the panel sideways so it stays on screen near the right or left edge of a phone.
  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel) return;
    panel.style.transform = "";
    const margin = 8;
    const rect = panel.getBoundingClientRect();
    let shift = 0;
    if (rect.right > window.innerWidth - margin) shift = window.innerWidth - margin - rect.right;
    if (rect.left + shift < margin) shift = margin - rect.left;
    if (shift) panel.style.transform = `translateX(${shift}px)`;
  }, [open]);

  if (!essential && !allTips) return null;

  return (
    <span ref={wrapperRef} className="relative inline-flex align-middle">
      <button
        ref={buttonRef}
        type="button"
        aria-label={`What is ${label}?`}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex size-7 items-center justify-center rounded-full border border-line bg-surface text-sm font-bold text-muted after:absolute after:-inset-2 hover:border-accent hover:text-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent aria-expanded:border-accent aria-expanded:text-accent"
      >
        ?
      </button>
      <span id={panelId} role="status">
        {open ? (
          <span
            ref={panelRef}
            className="absolute left-0 top-full z-20 mt-1 block w-72 max-w-[calc(100vw-1rem)] rounded-lg border border-line bg-surface px-3 py-2 text-sm font-normal text-ink shadow-lg"
          >
            {children}
          </span>
        ) : null}
      </span>
    </span>
  );
}

// Tells mounted HintBars to re-read storage (the "storage" event only fires in other tabs).
const HINTS_CHANGED = "signoff:hints-changed";

function subscribeHints(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(HINTS_CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(HINTS_CHANGED, onChange);
  };
}

/** Whether every "?" tip shows, not just the key ones. Off on the server and when storage is blocked. */
export function useShowAllTips(): boolean {
  return useSyncExternalStore(subscribeHints, () => showsAllTips(getHintStorage()), () => false);
}

/** For the Help page switch. Returns false when the choice couldn't be saved. */
export function changeShowAllTips(on: boolean): boolean {
  const saved = setShowAllTips(getHintStorage(), on);
  window.dispatchEvent(new Event(HINTS_CHANGED));
  return saved;
}

/** Brings back every page intro bar the person has hidden. For the Help page's "Show page tips again". */
export function showPageTipsAgain(): number {
  const cleared = clearHiddenHints(getHintStorage());
  window.dispatchEvent(new Event(HINTS_CHANGED));
  return cleared;
}

/**
 * One-line intro at the top of a page: what it's for and, optionally, the next step.
 * The × hides it and the choice is remembered per `id` in this browser. It always renders on the
 * server (and if storage is blocked), then hides after load if it was hidden before.
 */
export function HintBar({ id, children, next }: { id: string; children: ReactNode; next?: ReactNode }) {
  const stored = useSyncExternalStore(
    subscribeHints,
    () => isHintHidden(getHintStorage(), id),
    () => false,
  );
  // Hides it for this visit even when storage can't save the choice.
  const [dismissed, setDismissed] = useState(false);
  if (stored || dismissed) return null;

  return (
    <div className="flex items-start gap-2 rounded-lg border border-accent/25 bg-accent-tint py-2 pl-3 pr-1 text-ink">
      <div className="flex-1 py-1">
        <p>{children}</p>
        {next ? (
          <p className="mt-1 text-sm text-muted">
            <span className="font-semibold text-ink">Next step:</span> {next}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        aria-label="Hide this tip"
        onClick={() => {
          hideHint(getHintStorage(), id);
          setDismissed(true);
          window.dispatchEvent(new Event(HINTS_CHANGED));
        }}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-xl leading-none text-muted hover:bg-accent/10 hover:text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
}

/** Explains the * on required fields. Put it at the top of forms that mark fields with *. */
export function RequiredLegend() {
  return (
    <p className="text-sm text-muted">
      <span aria-hidden="true" className="font-semibold text-accent">
        *
      </span>{" "}
      must be filled in
    </p>
  );
}
