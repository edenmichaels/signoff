import "server-only";
import { overpassQuery, parseNominatim, parseOverpass, type FinderInput, type FoundSupplier } from "./finder";

// Public OpenStreetMap services: free, no key, light use only. Overridable for tests.
const NOMINATIM = process.env.OSM_NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const OVERPASS = process.env.OSM_OVERPASS_URL
  ? [process.env.OSM_OVERPASS_URL]
  : ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
const HEADERS = {
  "User-Agent": "SignOff/1.0 (sign shop supplier finder; https://github.com/edenmichaels/signoff)",
  Referer: "https://signoff-sq88.vercel.app/",
  Accept: "application/json",
};

export type FindResult = { ok: true; results: FoundSupplier[] } | { ok: false; message: string };

async function findCentre(postcode: string) {
  const res = await fetch(`${NOMINATIM}/search?postalcode=${postcode}&country=au&format=jsonv2&limit=1`, {
    headers: HEADERS,
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`postcode lookup answered ${res.status}`);
  return parseNominatim(await res.json());
}

async function searchBusinesses(query: string): Promise<unknown> {
  let last: unknown = null;
  // Try each public server in turn: they're often busy.
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { ...HEADERS, "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(15_000),
        cache: "no-store",
      });
      if (res.ok) return await res.json();
      last = new Error(`${new URL(url).hostname} answered ${res.status}`);
    } catch (e) {
      last = e;
    }
    console.error("Overpass server failed", url, last);
  }
  throw last ?? new Error("no map servers");
}

export async function findNearbySuppliers(input: FinderInput): Promise<FindResult> {
  let centre;
  try {
    centre = await findCentre(input.postcode);
  } catch (e) {
    console.error("Postcode lookup failed", e);
    return { ok: false, message: "Couldn't look up that postcode on the map right now. Try again in a minute, or use Google Maps." };
  }
  if (!centre) return { ok: false, message: `Couldn't find postcode ${input.postcode}.` };
  try {
    const json = await searchBusinesses(overpassQuery(centre, input.radius_km, input.type));
    return { ok: true, results: parseOverpass(json, centre, input.radius_km) };
  } catch (e) {
    console.error("Business search failed", e);
    return { ok: false, message: "The map's business search is busy right now. Try again in a minute, or use Google Maps." };
  }
}
