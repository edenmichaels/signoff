import { ClipboardList, Layers, MapPin, Store, Users, type LucideIcon } from "lucide-react";
import type { SearchKind } from "@/lib/search/groups";

/** Icon beside each search group heading (always with the group's word). */
export const SEARCH_ICONS: Record<SearchKind, LucideIcon> = {
  jobs: ClipboardList,
  customers: Users,
  sites: MapPin,
  products: Layers,
  suppliers: Store,
};
