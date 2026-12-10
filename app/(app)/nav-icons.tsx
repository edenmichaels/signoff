import { CircleHelp, ClipboardList, Layers, Settings, Truck, Users, type LucideIcon } from "lucide-react";
import type { MenuIcon } from "@/lib/nav/menu";

/** Icon shown beside each menu word (always with the word, never alone). */
export const NAV_ICONS: Record<MenuIcon, LucideIcon> = {
  jobs: ClipboardList,
  customers: Users,
  materials: Layers,
  orders: Truck,
  settings: Settings,
  help: CircleHelp,
};
