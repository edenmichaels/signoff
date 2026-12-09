import { describe, expect, it } from "vitest";
import { distanceKm, finderSchema, googleMapsUrl, overpassQuery, parseNominatim, parseOverpass } from "@/lib/suppliers/finder";

const brisbane = { lat: -27.4698, lon: 153.0251 };

describe("supplier finder", () => {
  it("checks the search form", () => {
    expect(finderSchema.safeParse({ postcode: "4006", radius_km: "25", type: "acrylic" }).success).toBe(true);
    expect(finderSchema.safeParse({ postcode: "400", radius_km: "25", type: "acrylic" }).error?.issues[0].message).toBe(
      "Enter a 4-digit postcode, like 4006.",
    );
    expect(finderSchema.safeParse({ postcode: "4006", radius_km: "500", type: "acrylic" }).success).toBe(false);
  });

  it("measures distance in km", () => {
    // Brisbane CBD to Surfers Paradise is about 70 km in a straight line
    expect(distanceKm(brisbane, { lat: -28.0023, lon: 153.4145 })).toBeCloseTo(70.5, 0);
    expect(distanceKm(brisbane, brisbane)).toBe(0);
  });

  it("builds a map query for the radius and type", () => {
    const q = overpassQuery(brisbane, 25, "signage");
    expect(q).toContain("around:25000,-27.46980,153.02510");
    expect(q).toContain('["name"~"sign|vinyl|graphics",i]');
    expect(q).toContain('["craft"="signmaker"]');
    expect(overpassQuery(brisbane, 10, "aluminium")).not.toContain("signmaker");
  });

  it("reads postcode centres", () => {
    expect(parseNominatim([{ lat: "-27.45", lon: "153.03" }])).toEqual({ lat: -27.45, lon: 153.03 });
    expect(parseNominatim([])).toBeNull();
  });

  it("lists results nearest first, with contact details, dropping duplicates and far-away ones", () => {
    const json = {
      elements: [
        { type: "node", id: 1, lat: -27.6, lon: 153.0, tags: { name: "Far Acrylics", phone: "07 1111 1111" } },
        {
          type: "way",
          id: 2,
          center: { lat: -27.47, lon: 153.03 },
          tags: { name: "Brisbane Plastics", "contact:phone": "07 2222 2222", website: "https://bp.test", "addr:housenumber": "5", "addr:street": "Main St", "addr:suburb": "Newstead", "addr:postcode": "4006" },
        },
        { type: "node", id: 3, lat: -27.47, lon: 153.03, tags: { name: "brisbane plastics" } },
        { type: "node", id: 4, lat: -27.47, lon: 153.03, tags: {} },
        { type: "node", id: 5, lat: -29.0, lon: 153.0, tags: { name: "Too Far Plastics" } },
      ],
    };
    const r = parseOverpass(json, brisbane, 20);
    expect(r.map((x) => x.name)).toEqual(["Brisbane Plastics", "Far Acrylics"]);
    expect(r[0]).toMatchObject({ osmId: "way/2", phone: "07 2222 2222", website: "https://bp.test", address: "5 Main St, Newstead, 4006" });
    expect(r[0].distanceKm).toBeLessThan(1);
  });

  it("makes a Google Maps search link", () => {
    expect(googleMapsUrl("acrylic", "4006")).toBe("https://www.google.com/maps/search/acrylic%20plastics%20supplier%20near%204006%20Australia");
  });
});
