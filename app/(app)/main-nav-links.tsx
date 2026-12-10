"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isCurrentPath } from "@/lib/nav/current";

export type MainNavLink = { href: string; label: string };

/** Menu links; the page you're on gets aria-current plus a thick accent underline and bolder text (not colour alone). */
export function MainNavLinks({ links }: { links: MainNavLink[] }) {
  const pathname = usePathname();
  return (
    <>
      {links.map((l) => {
        const current = isCurrentPath(pathname, l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current ? "page" : undefined}
            className={`nav-link rounded-b-none border-b-4 ${current ? "border-accent font-bold text-ink" : "border-transparent"}`}
          >
            {l.label}
          </Link>
        );
      })}
    </>
  );
}
