"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { searchEverything } from "@/app/(app)/search/actions";
import { SEARCH_ICONS } from "@/app/(app)/search/search-icons";
import { flattenResults, moveActive, normaliseSearch, type SearchItem } from "@/lib/search/groups";
import type { SearchResult } from "@/lib/search/run";

const DEBOUNCE_MS = 200;

/**
 * "Search" button for the header. Opens the search dialog on click or Ctrl+K / Cmd+K.
 * Without JavaScript it's a plain link to the /search page.
 */
export function SearchButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    // Let Ctrl/Cmd-click still open the search page in a new tab.
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <Link href="/search" onClick={onClick} aria-haspopup="dialog" aria-keyshortcuts="Control+K Meta+K" className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] border border-white/20 px-3 font-semibold text-on-bar hover:bg-white/10">
        <Search size={18} aria-hidden="true" />
        <span className="lg:max-xl:sr-only">Search</span>
        <kbd className="hidden rounded border border-white/20 px-1.5 text-xs font-normal text-on-bar-muted 2xl:inline">Ctrl K</kbd>
      </Link>
      {open ? <SearchDialog onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const latest = useRef(0);
  const [query, setQuery] = useState("");
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const baseId = useId();
  const listId = `${baseId}-list`;
  const optionId = (i: number) => `${baseId}-opt-${i}`;

  const groups = result?.ok ? result.groups : [];
  const items = flattenResults(groups);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => clearTimeout(timer.current);
  }, []);

  useEffect(() => {
    if (active >= 0) document.getElementById(optionId(active))?.scrollIntoView({ block: "nearest" });
    // optionId only depends on baseId, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  function onChange(value: string) {
    setQuery(value);
    setActive(-1);
    clearTimeout(timer.current);
    const q = normaliseSearch(value);
    const request = ++latest.current;
    if (!q) {
      setResult(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    timer.current = setTimeout(async () => {
      const found: SearchResult = await searchEverything(q).catch(() => ({
        ok: false as const,
        query: q,
        message: "Search didn't work. Check your internet connection and try again.",
      }));
      if (request !== latest.current) return; // a newer search has started
      setResult(found);
      setLoading(false);
      setActive(found.ok && found.groups.length > 0 ? 0 : -1);
    }, DEBOUNCE_MS);
  }

  function openItem(item: SearchItem) {
    dialogRef.current?.close();
    router.push(item.href);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => moveActive(a, e.key === "ArrowDown" ? 1 : -1, items.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && items[active]) openItem(items[active]);
      else if (normaliseSearch(query)) {
        dialogRef.current?.close();
        router.push(`/search?q=${encodeURIComponent(normaliseSearch(query))}`);
      }
    }
  }

  const q = normaliseSearch(query);
  const status = !q
    ? ""
    : loading
      ? "Searching…"
      : result && !result.ok
        ? result.message
        : items.length === 0
          ? `Nothing found for “${q}”. Check the spelling, or try part of a name.`
          : `${items.length} ${items.length === 1 ? "result" : "results"}. Use the up and down arrows to pick one.`;

  const starts = groups.map((_, g) => groups.slice(0, g).reduce((n, prev) => n + prev.items.length, 0));
  return (
    <dialog
      ref={dialogRef}
      aria-label="Search"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close(); // click on the dark backdrop
      }}
      className="mx-auto mt-[10vh] max-h-[80vh] w-[min(40rem,calc(100%-2rem))] flex-col rounded-xl border border-line bg-surface p-0 text-ink open:flex backdrop:bg-ink/40"
    >
      <div className="flex items-center gap-2 border-b border-line px-4">
        <Search size={20} aria-hidden="true" className="shrink-0 text-muted" />
        <input
          type="text"
          role="combobox"
          aria-label="Search jobs, customers, sites, products and suppliers"
          aria-expanded={items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? optionId(active) : undefined}
          autoComplete="off"
          spellCheck={false}
          autoFocus
          value={query}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Job number, customer, address, product…"
          className="min-h-14 min-w-0 flex-1 bg-transparent text-lg outline-none"
        />
        <button type="button" onClick={() => dialogRef.current?.close()} className="btn-secondary min-h-9 px-3 text-sm">
          Close
        </button>
      </div>

      <div role="listbox" id={listId} aria-label="Search results" className="overflow-y-auto">
        {groups.map((group, g) => {
          const Icon = SEARCH_ICONS[group.kind];
          const headingId = `${baseId}-${group.kind}`;
          return (
            <div key={group.kind} role="group" aria-labelledby={headingId} className="py-1">
              <div id={headingId} className="flex items-center gap-2 px-4 pt-2 pb-1 text-sm font-semibold text-muted">
                <Icon size={18} aria-hidden="true" />
                {group.label}
              </div>
              {group.items.map((item, n) => {
                const i = starts[g] + n;
                const selected = i === active;
                return (
                  <div
                    key={item.id}
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    onClick={() => openItem(item)}
                    onMouseMove={() => setActive(i)}
                    className={`flex min-h-11 cursor-pointer flex-col justify-center border-l-4 px-4 py-1.5 ${selected ? "border-accent bg-sunken" : "border-transparent"}`}
                  >
                    <span className="font-semibold">{item.title}</span>
                    {item.detail ? <span className="text-sm text-muted">{item.detail}</span> : null}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      <p role="status" className={status ? "border-t border-line px-4 py-2 text-sm text-muted" : "sr-only"}>
        {status}
      </p>
      <p aria-hidden="true" className="hidden border-t border-line px-4 py-2 text-xs text-muted md:block">
        ↑ ↓ to move · Enter to open · Esc to close
      </p>
    </dialog>
  );
}
