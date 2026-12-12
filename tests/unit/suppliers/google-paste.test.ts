import { describe, expect, it } from "vitest";
import { nameFromPlaceUrl, parseGoogleMapsPaste } from "@/lib/suppliers/google-paste";

describe("pasting from Google Maps", () => {
  it("takes the business name from a place link", () => {
    const url = "https://www.google.com/maps/place/Signwave+Newstead/@-27.4510,153.0440,17z/data=!3m1!4b1";
    expect(nameFromPlaceUrl(url)).toBe("Signwave Newstead");
    expect(parseGoogleMapsPaste(url)).toMatchObject({ name: "Signwave Newstead", shortLink: null, website: null });
    expect(nameFromPlaceUrl("https://www.google.com/maps/place/Caf%C3%A9+%26+Signs/@1,2")).toBe("Café & Signs");
  });

  it("reads the details from copied panel text", () => {
    const text = `Brisbane Acrylics
4.6
(38)
Plastic fabrication service
Open ⋅ Closes 4:30 pm
12 Example St, Newstead QLD 4006
brisbaneacrylics.com.au
(07) 3252 1234
Suggest an edit`;
    expect(parseGoogleMapsPaste(text)).toEqual({
      name: "Brisbane Acrylics",
      phone: "(07) 3252 1234",
      email: null,
      website: "https://brisbaneacrylics.com.au",
      address: "12 Example St, Newstead QLD 4006",
      shortLink: null,
    });
  });

  it("handles the Share text with a short link, and mobile numbers", () => {
    const text = "Metal Mart Brisbane\n5 Factory Rd, Eagle Farm QLD 4009\n0412 345 678\nhttps://maps.app.goo.gl/AbC123xyz";
    expect(parseGoogleMapsPaste(text)).toMatchObject({
      name: "Metal Mart Brisbane",
      phone: "0412 345 678",
      address: "5 Factory Rd, Eagle Farm QLD 4009",
      website: null,
      shortLink: "https://maps.app.goo.gl/AbC123xyz",
    });
  });

  it("keeps a real website link and an email", () => {
    const r = parseGoogleMapsPaste("Sign Supplies Co\nhttps://signsupplies.test/brisbane\norders@signsupplies.test\n1300 123 456");
    expect(r).toMatchObject({ website: "https://signsupplies.test/brisbane", email: "orders@signsupplies.test", phone: "1300 123 456" });
  });
});
