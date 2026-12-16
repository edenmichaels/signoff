"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrentPath } from "@/lib/nav/current";
import type { MenuLink } from "@/lib/nav/menu";
import { NAV_ICONS } from "./nav-icons";

/** Top bar links; the page you're on gets aria-current, a lighter tile and a yellow underline (not colour alone). */
export function MainNavLinks({ links }: { links: MenuLink[] }) {
  const pathname = usePathname();
  return (
    <>
      {links.map((l) => {
        const current = isCurrentPath(pathname, l.href);
        const Icon = NAV_ICONS[l.icon];
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current ? "page" : undefined}
            className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 font-semibold hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-highlight lg:px-3.5 ${current ? "bg-white/10 text-on-bar shadow-[inset_0_-3px_0_var(--color-highlight)]" : "text-on-bar-muted"}`}
          >
            <Icon size={18} aria-hidden="true" />
            {l.label}
          </Link>
        );
      })}
    </>
  );
}
