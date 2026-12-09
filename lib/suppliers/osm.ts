import "server-only";
import { overpassQuery, parseNominatim, parseOverpass, type FinderInput, type FoundSupplier } from "./finder";

// Public OpenStreetMap services: free, no key, light use only. Overridable for tests.
const NOMINATIM = process.env.OSM_NOMINATIM_URL || "https://nominatim.openstreetmap.org";
const OVERPASS = process.env.OSM_OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const HEADERS = { "User-Agent": "SignOff/1.0 (sign shop supplier finder)", Accept: "application/json" };

export type FindResult = { ok: true; results: FoundSupplier[] } | { ok: false; message: string };

export async function findNearbySuppliers(input: FinderInput): Promise<FindResult> {
  try {
    const geo = await fetch(`${NOMINATIM}/search?postalcode=${input.postcode}&country=au&format=jsonv2&limit=1`, {
      headers: HEADERS,
      signal: AbortSignal.timeout(10_000),
    });
    if (!geo.ok) return { ok: false, message: "The map service is busy. Try again in a minute." };
    const centre = parseNominatim(await geo.json());
    if (!centre) return { ok: false, message: `Couldn't find postcode ${input.postcode}.` };

    const res = await fetch(OVERPASS, {
      method: "POST",
      headers: { ...HEADERS, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ data: overpassQuery(centre, input.radius_km, input.type) }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return { ok: false, message: "The map service is busy. Try again in a minute." };
    return { ok: true, results: parseOverpass(await res.json(), centre, input.radius_km) };
  } catch {
    return { ok: false, message: "Couldn't reach the map service. Try again in a minute." };
  }
}
