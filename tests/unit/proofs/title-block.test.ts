import { describe, expect, it } from "vitest";
import { buildTitleBlock, type TitleBlockInput } from "@/lib/proofs/title-block";

const input: TitleBlockInput = {
  shop: { name: "Demo Signs", address: "1 Main St, Brisbane", units: "mm" },
  job: { jobNumber: "J-2026-0007", title: "Shopfront fascia" },
  customer: { name: "Bean There Cafe" },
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

  it("always shows the colour disclaimer", () => {
    expect(block.disclaimer).toContain("Colours on screen are approximate");
    const custom = buildTitleBlock({ ...input, proof: { ...input.proof, disclaimer: "Check spelling." } });
    expect(custom.disclaimer).toContain("Check spelling.");
    expect(custom.disclaimer).toContain("Colours on screen are approximate");
  });

  it("uses inches when the shop works in inches", () => {
    const b = buildTitleBlock({ ...input, shop: { ...input.shop, units: "in" } });
    expect(b.items[0].size).toBe('94.49" × 23.62"');
  });
});
