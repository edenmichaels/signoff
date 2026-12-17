"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import type { MenuLink } from "@/lib/nav/menu";
import { NAV_ICONS } from "./nav-icons";

/** Computer top bar: the shop name opens a small menu with Settings, Help and Sign out (passed in as children). */
export function AccountMenu({ shopName, links, children }: { shopName: string; links: MenuLink[]; children: ReactNode }) {
  const menu = useRef<HTMLDivElement>(null);
  return (
    <div className="relative hidden lg:block">
      <button
        type="button"
        popoverTarget="account-menu"
        className="inline-flex min-h-11 max-w-56 shrink-0 items-center gap-2 rounded-lg px-3 font-semibold text-on-bar hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-highlight"
      >
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-highlight text-sm font-bold text-on-highlight">
          {initials(shopName)}
        </span>
        <span className="truncate max-xl:sr-only">{shopName}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>
      <div
        id="account-menu"
        ref={menu}
        popover="auto"
        onSubmit={() => menu.current?.hidePopover()}
        className="fixed top-16 right-4 left-auto m-0 w-72 rounded-xl border border-line bg-surface p-2 text-ink shadow-lg"
      >
        <ul className="flex flex-col gap-1">
          {links.map((l) => {
            const Icon = NAV_ICONS[l.icon];
            return (
              <li key={l.href}>
                <Link href={l.href} onClick={() => menu.current?.hidePopover()} className="nav-link w-full gap-2">
                  <Icon size={20} aria-hidden="true" />
                  {l.label}
                </Link>
              </li>
            );
          })}
          <li>{children}</li>
        </ul>
      </div>
    </div>
  );
}

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2)).toUpperCase();
}
