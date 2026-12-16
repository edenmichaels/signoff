import { can, type Role } from "@/lib/shops/roles";

export type MenuIcon = "jobs" | "installs" | "dashboard" | "customers" | "materials" | "orders" | "settings" | "help";
export type MenuLink = { href: string; label: string; icon: MenuIcon };

/** The main menu for a role, in menu order. Installers only get Jobs and Help. */
export function menuLinksFor(role: Role): MenuLink[] {
  const links: (MenuLink & { show: boolean })[] = [
    { href: "/jobs", label: "Jobs", icon: "jobs", show: true },
    { href: "/installs", label: "Installs", icon: "installs", show: true },
    { href: "/dashboard", label: "Dashboard", icon: "dashboard", show: can.manageQuotes(role) },
    { href: "/customers", label: "Customers", icon: "customers", show: can.manageCustomers(role) },
    { href: "/materials", label: "Materials", icon: "materials", show: can.seeMaterials(role) },
    { href: "/orders", label: "Orders", icon: "orders", show: can.manageMaterials(role) },
    { href: "/settings", label: "Settings", icon: "settings", show: can.manageShop(role) },
    { href: "/help", label: "Help", icon: "help", show: true },
  ];
  return links.filter((l) => l.show).map(({ href, label, icon }) => ({ href, label, icon }));
}

/** Phone tab bar: the first few links become tabs, the rest go under "More". */
export function splitTabs<T>(links: T[], maxTabs = 4): { tabs: T[]; more: T[] } {
  return { tabs: links.slice(0, maxTabs), more: links.slice(maxTabs) };
}

/** Computer top bar: the work pages stay on the bar; Settings and Help go in the menu under the shop name. */
export function splitDesktop(links: MenuLink[]): { main: MenuLink[]; account: MenuLink[] } {
  const inAccount = (l: MenuLink) => l.icon === "settings" || l.icon === "help";
  return { main: links.filter((l) => !inAccount(l)), account: links.filter(inAccount) };
}
