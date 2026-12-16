import Link from "next/link";
import { Suspense } from "react";
import { SearchButton } from "@/components/search-dialog";
import { LogOut } from "lucide-react";
import { BrandStyle } from "@/components/brand-style";
import { InstallOfferKeeper } from "@/components/install-app";
import { OfflineSupport } from "@/components/offline-support";
import { requireShop } from "@/lib/data/session";
import { menuLinksFor, splitDesktop } from "@/lib/nav/menu";
import { AccountMenu } from "./account-menu";
import { BottomNav } from "./bottom-nav";
import { MainNavLinks } from "./main-nav-links";
import { SignOutForm } from "./sign-out-form";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col overflow-x-clip pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
      {/* Always dark, like a signboard, in light and dark mode. */}
      <header className="sticky top-0 z-10 bg-bar text-on-bar">
        <div className="mx-auto flex min-h-14 max-w-[1600px] items-center gap-x-4 px-4 py-1.5 md:min-h-16">
          <Link href="/jobs" aria-label="SignOff, go to Jobs" className="font-heading text-2xl font-extrabold tracking-tight">
            Sign<span className="ml-0.5 rounded-md bg-accent px-1.5 text-on-accent ring-1 ring-white/30 ring-inset">Off</span>
          </Link>
          <Suspense fallback={<NavPlaceholder />}>
            <MainNav />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <OfflineSupport />
        </Suspense>
        <InstallOfferKeeper />
      </header>
      <Suspense fallback={null}>
        <ShopColours />
      </Suspense>
      {children}
    </div>
  );
}

async function ShopColours() {
  const { active } = await requireShop();
  return <BrandStyle main={active.shop.brand_color} highlight={active.shop.highlight_color} />;
}

/** Grey pills where the menu goes while the page loads, so the bar doesn't jump. */
function NavPlaceholder() {
  return (
    <div aria-hidden="true" className="hidden flex-1 items-center gap-2 md:flex">
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="h-5 w-20 rounded bg-white/10" />
      ))}
    </div>
  );
}

const signOutButtonClass = "nav-link w-full gap-2";

async function MainNav() {
  const { active } = await requireShop();
  const links = menuLinksFor(active.role);
  const { main, account } = splitDesktop(links);
  const shopName = `${active.shop.name}${active.shop.is_demo ? " (demo)" : ""}`;
  return (
    <>
      <nav aria-label="Main" className="hidden min-w-0 flex-1 items-center gap-1 md:flex">
        <MainNavLinks links={main} />
      </nav>
      <span className="ml-auto truncate text-sm text-on-bar-muted md:hidden">{shopName}</span>
      <SearchButton />
      <AccountMenu shopName={shopName} links={account}>
        <SignOutForm>
          <button type="submit" className={signOutButtonClass}>
            <LogOut size={20} aria-hidden="true" />
            Sign out
          </button>
        </SignOutForm>
      </AccountMenu>
      <BottomNav links={links}>
        <SignOutForm>
          <button type="submit" className={signOutButtonClass}>
            <LogOut size={20} aria-hidden="true" />
            Sign out
          </button>
        </SignOutForm>
      </BottomNav>
    </>
  );
}
