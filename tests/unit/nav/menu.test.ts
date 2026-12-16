import { describe, expect, it } from "vitest";
import { menuLinksFor, splitDesktop, splitTabs } from "@/lib/nav/menu";

const labels = (role: Parameters<typeof menuLinksFor>[0]) => menuLinksFor(role).map((l) => l.label);

describe("menuLinksFor", () => {
  it("gives the owner every menu item", () => {
    expect(labels("owner")).toEqual(["Jobs", "Installs", "Dashboard", "Customers", "Materials", "Orders", "Settings", "Help"]);
  });

  it("gives office everything but Settings", () => {
    expect(labels("office")).toEqual(["Jobs", "Installs", "Dashboard", "Customers", "Materials", "Orders", "Help"]);
  });

  it("gives designers Jobs, Materials and Help", () => {
    expect(labels("designer")).toEqual(["Jobs", "Installs", "Materials", "Help"]);
  });

  it("gives installers Jobs and Help only", () => {
    expect(labels("installer")).toEqual(["Jobs", "Installs", "Help"]);
  });

  it("keeps an icon with every link", () => {
    expect(menuLinksFor("owner").every((l) => l.icon.length > 0)).toBe(true);
  });
});

describe("splitTabs", () => {
  it("puts the first 4 in tabs and the rest under More", () => {
    expect(splitTabs([1, 2, 3, 4, 5, 6])).toEqual({ tabs: [1, 2, 3, 4], more: [5, 6] });
  });

  it("leaves More empty when there are 4 or fewer", () => {
    expect(splitTabs([1, 2])).toEqual({ tabs: [1, 2], more: [] });
  });
});

describe("splitDesktop", () => {
  it("keeps the work pages on the bar and puts Settings and Help under the shop name", () => {
    const { main, account } = splitDesktop(menuLinksFor("owner"));
    expect(main.map((l) => l.label)).toEqual(["Jobs", "Installs", "Dashboard", "Customers", "Materials", "Orders"]);
    expect(account.map((l) => l.label)).toEqual(["Settings", "Help"]);
  });
  it("an installer keeps Jobs and Installs on the bar and Help in the menu", () => {
    const { main, account } = splitDesktop(menuLinksFor("installer"));
    expect(main.map((l) => l.label)).toEqual(["Jobs", "Installs"]);
    expect(account.map((l) => l.label)).toEqual(["Help"]);
  });
});
