import { z } from "zod";

/** Kinds of supplier the finder looks for, and the words in a business name that suggest each. */
export const FINDER_TYPES = {
  signage: { label: "Sign supplies and sign makers", words: ["sign", "vinyl", "graphics"], google: "sign supplies" },
  acrylic: { label: "Acrylic and plastics", words: ["acrylic", "plastic", "perspex", "polycarbonate"], google: "acrylic plastics supplier" },
  aluminium: { label: "Aluminium and metal", words: ["alumin", "metal", "steel", "fabricat"], google: "aluminium supplier" },
  printing: { label: "Print and display", words: ["print", "display", "banner"], google: "wide format print supplies" },
} as const;
export type FinderType = keyof typeof FINDER_TYPES;

export const finderSchema = z.object({
  postcode: z
    .string({ error: "Enter a postcode." })
    .trim()
    .regex(/^\d{4}$/, { error: "Enter a 4-digit postcode, like 4006." }),
  radius_km: z.coerce
    .number({ error: "Choose how far to look." })
    .int()
    .min(1, { error: "At least 1 km." })
    .max(100, { error: "At most 100 km." }),
  type: z.enum(Object.keys(FINDER_TYPES) as [FinderType, ...FinderType[]], { error: "Choose what to look for." }),
});
export type FinderInput = z.infer<typeof finderSchema>;

export type Point = { lat: number; lon: number };

export type FoundSupplier = {
  osmId: string;
  name: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  address: string | null;
  distanceKm: number;
};

/** Straight-line distance between two points on Earth, in km. */
export function distanceKm(a: Point, b: Point): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Overpass (OpenStreetMap) query: named businesses within the radius whose name or trade matches the type. */
export function overpassQuery(centre: Point, radiusKm: number, type: FinderType): string {
  const around = `around:${Math.round(radiusKm * 1000)},${centre.lat.toFixed(5)},${centre.lon.toFixed(5)}`;
  const words = FINDER_TYPES[type].words.join("|");
  const extra = type === "signage" ? `nwr(${around})["craft"="signmaker"];` : "";
  return `[out:json][timeout:12];(nwr(${around})["name"~"${words}",i]["highway"!~"."]["amenity"!~"^(school|place_of_worship|parking)$"];${extra});out center tags 200;`;
}

type OsmElement = {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
};

function address(t: Record<string, string>): string | null {
  const street = [t["addr:housenumber"], t["addr:street"]].filter(Boolean).join(" ");
  const parts = [street, t["addr:suburb"] ?? t["addr:city"], t["addr:postcode"]].filter(Boolean);
  return t["addr:full"] ?? (parts.length ? parts.join(", ") : null);
}

/** Tidies Overpass results into a list nearest first, dropping duplicates and things with no name. */
export function parseOverpass(json: unknown, centre: Point, radiusKm: number): FoundSupplier[] {
  const elements = ((json as { elements?: OsmElement[] })?.elements ?? []).filter((e) => e.tags?.name);
  const out: FoundSupplier[] = [];
  const seen = new Set<string>();
  for (const e of elements) {
    const t = e.tags!;
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (lat === undefined || lon === undefined) continue;
    const d = distanceKm(centre, { lat, lon });
    if (d > radiusKm) continue;
    const key = t.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      osmId: `${e.type}/${e.id}`,
      name: t.name.trim(),
      phone: t.phone ?? t["contact:phone"] ?? null,
      email: t.email ?? t["contact:email"] ?? null,
      website: t.website ?? t["contact:website"] ?? null,
      address: address(t),
      distanceKm: Math.round(d * 10) / 10,
    });
  }
  return out.sort((a, b) => a.distanceKm - b.distanceKm);
}

/** Reads the centre of a postcode from a Nominatim answer. */
export function parseNominatim(json: unknown): Point | null {
  const first = Array.isArray(json) ? (json[0] as { lat?: string; lon?: string } | undefined) : undefined;
  const lat = Number(first?.lat);
  const lon = Number(first?.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && first ? { lat, lon } : null;
}

/** Same search in Google Maps, for the businesses OpenStreetMap doesn't know about. */
export function googleMapsUrl(type: FinderType, postcode: string): string {
  return `https://www.google.com/maps/search/${encodeURIComponent(`${FINDER_TYPES[type].google} near ${postcode} Australia`)}`;
}
