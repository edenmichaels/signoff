import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions";
import { requireShop } from "@/lib/data/session";
import { can } from "@/lib/shops/roles";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-white">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
          <Link href="/jobs" className="font-heading text-xl font-bold">
            Sign<span className="text-accent">Off</span>
          </Link>
          <Suspense fallback={<nav className="flex-1" />}>
            <MainNav />
          </Suspense>
          <form action={signOut}>
            <button type="submit" className="btn-secondary">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <Suspense fallback={<p className="p-6 text-muted">Loading…</p>}>{children}</Suspense>
    </div>
  );
}

async function MainNav() {
  const { active } = await requireShop();
  const links = [
    { href: "/jobs", label: "Jobs", show: true },
    { href: "/customers", label: "Customers", show: can.manageCustomers(active.role) },
    { href: "/materials", label: "Materials", show: can.seeMaterials(active.role) },
    { href: "/orders", label: "Orders", show: can.manageMaterials(active.role) },
    { href: "/settings", label: "Settings", show: can.manageShop(active.role) },
  ];
  return (
    <nav aria-label="Main" className="flex flex-1 flex-wrap items-center gap-1">
      {links
        .filter((l) => l.show)
        .map((l) => (
          <Link key={l.href} href={l.href} className="nav-link">
            {l.label}
          </Link>
        ))}
      <span className="ml-auto text-sm text-muted">
        {active.shop.name}
        {active.shop.is_demo ? " (demo)" : ""}
      </span>
    </nav>
  );
}
