import Link from "next/link";
import { Suspense } from "react";
import { SearchButton } from "@/components/search-dialog";
import { LogOut } from "lucide-react";
import { InstallOfferKeeper } from "@/components/install-app";
import { OfflineSupport } from "@/components/offline-support";
import { requireShop } from "@/lib/data/session";
import { menuLinksFor } from "@/lib/nav/menu";
import { BottomNav } from "./bottom-nav";
import { MainNavLinks } from "./main-nav-links";
import { SignOutForm } from "./sign-out-form";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
          <Link href="/jobs" className="font-heading text-xl font-bold">
            Sign<span className="text-accent">Off</span>
          </Link>
          <Suspense fallback={<nav className="flex-1" />}>
            <MainNav />
          </Suspense>
          <SearchButton />
          <SignOutForm className="hidden md:block">
            <button type="submit" className="btn-secondary">
              Sign out
            </button>
          </SignOutForm>
        </div>
        <Suspense fallback={null}>
          <OfflineSupport />
        </Suspense>
        <InstallOfferKeeper />
      </header>
      {children}
    </div>
  );
}

async function MainNav() {
  const { active } = await requireShop();
  const links = menuLinksFor(active.role);
  return (
    <>
      <nav aria-label="Main" className="hidden flex-1 flex-wrap items-center gap-1 md:flex">
        <MainNavLinks links={links} />
      </nav>
      <span className="ml-auto text-sm text-muted">
        {active.shop.name}
        {active.shop.is_demo ? " (demo)" : ""}
      </span>
      <BottomNav links={links}>
        <SignOutForm>
          <button type="submit" className="nav-link w-full gap-2 border-l-4 border-transparent">
            <LogOut size={20} aria-hidden="true" />
            Sign out
          </button>
        </SignOutForm>
      </BottomNav>
    </>
  );
}
