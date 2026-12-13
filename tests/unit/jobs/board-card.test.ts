import { describe, expect, it } from "vitest";
import { initials, materialsOrdered, shortDate, vehicleLabel } from "@/lib/jobs/board-card";

describe("shortDate", () => {
  it("drops the year when it's this year", () => {
    expect(shortDate("2026-12-09", "2026-12-11")).toBe("9 Dec");
    expect(shortDate("2026-01-20", "2026-12-11")).toBe("20 Jan");
  });
  it("keeps the year otherwise", () => {
    expect(shortDate("2027-02-03", "2026-12-11")).toBe("3 Feb 2027");
  });
  it("returns odd input as is", () => {
    expect(shortDate("soon", "2026-12-11")).toBe("soon");
    expect(shortDate("2026-13-01", "2026-12-11")).toBe("2026-13-01");
  });
});

describe("initials", () => {
  it("uses up to two words of the email name", () => {
    expect(initials("jo.smith@shop.com.au")).toBe("JS");
    expect(initials("eden@shop.com.au")).toBe("E");
    expect(initials("Sam Lee")).toBe("SL");
    expect(initials("a_b-c@x.com")).toBe("AB");
  });
  it("falls back to a question mark", () => {
    expect(initials("@x.com")).toBe("?");
    expect(initials("")).toBe("?");
  });
});

describe("materialsOrdered", () => {
  it("is true when everything not in the rack is on a sent or received order", () => {
    expect(materialsOrdered([{ inRack: false, orderStatus: "sent" }, { inRack: true, orderStatus: null }])).toBe(true);
    expect(materialsOrdered([{ inRack: false, orderStatus: "received" }])).toBe(true);
  });
  it("is false while something is still to order or only on a draft", () => {
    expect(materialsOrdered([{ inRack: false, orderStatus: "sent" }, { inRack: false, orderStatus: null }])).toBe(false);
    expect(materialsOrdered([{ inRack: false, orderStatus: "draft" }])).toBe(false);
  });
  it("is false with nothing ordered", () => {
    expect(materialsOrdered([])).toBe(false);
    expect(materialsOrdered([{ inRack: true, orderStatus: null }])).toBe(false);
  });
});

describe("vehicleLabel", () => {
  it("shows the make and model on car jobs", () => {
    expect(vehicleLabel({ job_type: "vehicle", vehicle_make_model: "Toyota HiAce 2022" })).toBe("Toyota HiAce 2022");
  });
  it("says Car / vehicle when the make and model aren't filled in", () => {
    expect(vehicleLabel({ job_type: "vehicle", vehicle_make_model: null })).toBe("Car / vehicle");
  });
  it("shows nothing for sign jobs", () => {
    expect(vehicleLabel({ job_type: "sign", vehicle_make_model: null })).toBeNull();
  });
});
