"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrentPath } from "@/lib/nav/current";
import type { MenuLink } from "@/lib/nav/menu";
import { NAV_ICONS } from "./nav-icons";

/** Menu links; the page you're on gets aria-current plus a thick accent underline and bolder text (not colour alone). */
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
            className={`nav-link gap-2 rounded-b-none border-b-4 ${current ? "border-accent font-bold text-ink" : "border-transparent"}`}
          >
            <Icon size={18} aria-hidden="true" />
            {l.label}
          </Link>
        );
      })}
    </>
  );
}
