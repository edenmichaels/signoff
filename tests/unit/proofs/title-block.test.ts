import { describe, expect, it } from "vitest";
import { buildTitleBlock, initialsFrom, type TitleBlockInput } from "@/lib/proofs/title-block";

const input: TitleBlockInput = {
  shop: { name: "Demo Signs", address: "1 Main St, Brisbane", units: "mm" },
  job: { jobNumber: "J-2026-0007", title: "Shopfront fascia" },
  customer: { name: "Bean There Cafe", contactName: "Sam Lee", phone: "0400 111 222" },
  preparedBy: "JM",
  site: { address: "12 Example St, Brisbane" },
  proof: { revision: "B", date: new Date("2026-12-08T03:00:00Z"), disclaimer: "Colours on screen are approximate." },
  items: [
    {
      name: "Fascia",
      widthMm: 2400,
      heightMm: 600,
      qty: 1,
      fixing: "Rivnuts to fascia",
      materials: [
        { name: "ACM 3 mm white", coverage: "backing", colourCode: null },
        { name: "Cast vinyl", coverage: "lettering", colourCode: "Oracal 951-031 Red" },
      ],
    },
    {
      name: "Door decal",
      widthMm: 600,
      heightMm: 300,
      qty: 2,
      fixing: null,
      materials: [{ name: "Etch film", coverage: "full_face", colourCode: "3M 7725-314" }],
    },
  ],
};

describe("title block", () => {
  const block = buildTitleBlock(input);
  const text = JSON.stringify(block);

  it("shows the job number, revision and date", () => {
    expect(block.fields).toContainEqual({ label: "Job", value: "J-2026-0007" });
    expect(block.fields).toContainEqual({ label: "Revision", value: "Rev B" });
    expect(block.fields.find((f) => f.label === "Date")?.value).toMatch(/2026/);
  });

  it("shows the customer and site", () => {
    expect(text).toContain("Bean There Cafe");
    expect(text).toContain("12 Example St, Brisbane");
  });

  it("lists every sign with its size and quantity", () => {
    expect(block.items[0]).toMatchObject({ name: "Fascia", size: "2400 × 600 mm", qty: "× 1" });
    expect(block.items[1]).toMatchObject({ name: "Door decal", size: "600 × 300 mm", qty: "× 2" });
  });

  it("lists every material with its colour code", () => {
    expect(block.items[0].materials).toEqual([
      "ACM 3 mm white (backing)",
      "Cast vinyl (lettering): Oracal 951-031 Red",
    ]);
    expect(block.items[1].materials).toEqual(["Etch film (full face): 3M 7725-314"]);
  });

  it("shows fixings", () => {
    expect(block.items[0].fixing).toBe("Rivnuts to fascia");
  });

  it("always shows a colour warning, and the shop's own footer text", () => {
    expect(block.colourNote.join(" ")).toMatch(/Colours may vary/);
    expect(block.disclaimer).toContain("Colours on screen are approximate");
    const custom = buildTitleBlock({
      ...input,
      proof: { ...input.proof, disclaimer: "This design and artwork shall remain the property of Demo Signs." },
    });
    expect(custom.disclaimer).toBe("This design and artwork shall remain the property of Demo Signs.");
    expect(custom.colourNote.join(" ")).toMatch(/Colours may vary/);
  });

  it("fills the bottom strip like the shop's own proof template", () => {
    expect(block.strip).toEqual({
      client: "Bean There Cafe",
      location: "12 Example St, Brisbane",
      preparedBy: "JM",
      date: "08/12/2026",
      contact: "Sam Lee 0400 111 222",
      version: "Rev B",
      jobNumber: "J-2026-0007",
    });
  });

  it("names the shop in the proof-read warning", () => {
    expect(block.proofReadNote).toContain("Demo Signs will not be liable");
  });

  it("leaves blanks rather than making things up", () => {
    const b = buildTitleBlock({ ...input, site: null, preparedBy: null, customer: { name: "Bean There Cafe" } });
    expect(b.strip.location).toBe("");
    expect(b.strip.preparedBy).toBe("");
    expect(b.strip.contact).toBe("");
  });

  it("uses inches when the shop works in inches", () => {
    const b = buildTitleBlock({ ...input, shop: { ...input.shop, units: "in" } });
    expect(b.items[0].size).toBe('94.49" × 23.62"');
  });
});

describe("initials for 'Prepared by'", () => {
  it.each([
    ["jake.morris@iguanasigns.com.au", "JM"],
    ["jake_morris@x.com", "JM"],
    ["jm@x.com", "JM"],
    ["eden@x.com", "ED"],
    ["", ""],
  ])("%s → %s", (email, initials) => {
    expect(initialsFrom(email)).toBe(initials);
  });
});

describe("vehicle wrap proofs", () => {
  const input: TitleBlockInput = {
    shop: { name: "Demo Signs", address: null, units: "mm" },
    job: { jobNumber: "J-2026-0042", title: "HiAce half wrap" },
    customer: { name: "Yeppoon Plumbing" },
    site: null,
    proof: { revision: "A", date: new Date("2026-12-13T02:00:00Z"), disclaimer: null },
    items: [],
  };

  it("has no vehicle heading on a sign proof", () => {
    const b = buildTitleBlock(input);
    expect(b.heading).toBeNull();
    expect(b.mockupLabel).toBe("MOCK-UP ON SITE PHOTO (FOR ILLUSTRATION, NOT TO SCALE)");
  });

  it("heads a car proof with the vehicle and lists its details", () => {
    const b = buildTitleBlock({ ...input, vehicle: { makeModel: "Toyota HiAce 2022", colour: "White", rego: "123ABC", coverage: "Half wrap" } });
    expect(b.heading).toBe("VEHICLE WRAP PROOF: Toyota HiAce 2022 · White · Rego 123ABC · Half wrap");
    expect(b.mockupLabel).toBe("MOCK-UP ON VEHICLE PHOTO (FOR ILLUSTRATION, NOT TO SCALE)");
    expect(b.fields).toContainEqual({ label: "Rego", value: "123ABC" });
  });

  it("leaves out vehicle details that aren't filled in", () => {
    const b = buildTitleBlock({ ...input, vehicle: { makeModel: null, colour: null, rego: "123ABC", coverage: null } });
    expect(b.heading).toBe("VEHICLE WRAP PROOF: Rego 123ABC");
    expect(b.fields.map((f) => f.label)).not.toContain("Vehicle");
    expect(buildTitleBlock({ ...input, vehicle: { makeModel: null, colour: null, rego: null, coverage: null } }).heading).toBe("VEHICLE WRAP PROOF");
  });
});
