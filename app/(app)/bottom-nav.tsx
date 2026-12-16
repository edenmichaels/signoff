"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, type ReactNode } from "react";
import { Menu } from "lucide-react";
import { isCurrentPath } from "@/lib/nav/current";
import { splitTabs, type MenuLink } from "@/lib/nav/menu";
import { NAV_ICONS } from "./nav-icons";

const tabClass = "group flex min-h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-xs font-semibold text-ink focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-accent";
/** The icon sits in a pill that turns yellow on the tab you're on (plus bold text, not colour alone). */
const pillClass = (current: boolean) => `flex h-8 w-14 items-center justify-center rounded-full ${current ? "bg-highlight text-on-highlight" : ""}`;

/**
 * Phone menu (under 768px): a fixed tab bar at the bottom with up to 4 tabs plus "More".
 * "More" opens a small sheet with the other pages and Sign out (passed in as children).
 */
export function BottomNav({ links, children }: { links: MenuLink[]; children: ReactNode }) {
  const pathname = usePathname();
  const sheet = useRef<HTMLDivElement>(null);
  const { tabs, more } = splitTabs(links);
  const moreCurrent = more.some((l) => isCurrentPath(pathname, l.href));
  const closeSheet = () => sheet.current?.hidePopover();

  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
      <div className="flex">
        {tabs.map((l) => {
          const current = isCurrentPath(pathname, l.href);
          const Icon = NAV_ICONS[l.icon];
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={current ? "page" : undefined}
              className={`${tabClass} ${current ? "font-bold" : ""}`}
            >
              <span className={pillClass(current)}>
                <Icon size={20} aria-hidden="true" />
              </span>
              {l.label}
            </Link>
          );
        })}
        <button
          type="button"
          popoverTarget="nav-more"
          className={`${tabClass} ${moreCurrent ? "font-bold" : ""}`}
        >
          <span className={pillClass(moreCurrent)}>
            <Menu size={20} aria-hidden="true" />
          </span>
          More
        </button>
      </div>
      <div
        id="nav-more"
        ref={sheet}
        popover="auto"
        className="fixed top-auto right-2 bottom-[calc(5rem+env(safe-area-inset-bottom))] left-auto m-0 w-56 rounded-xl border border-line bg-surface p-2 text-ink shadow-lg"
      >
        <ul className="flex flex-col gap-1">
          {more.map((l) => {
            const current = isCurrentPath(pathname, l.href);
            const Icon = NAV_ICONS[l.icon];
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  onClick={closeSheet}
                  aria-current={current ? "page" : undefined}
                  className={`nav-link w-full gap-2 border-l-4 ${current ? "border-accent font-bold" : "border-transparent"}`}
                >
                  <Icon size={20} aria-hidden="true" />
                  {l.label}
                </Link>
              </li>
            );
          })}
          <li>{children}</li>
        </ul>
      </div>
    </nav>
  );
}
