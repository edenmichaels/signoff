import { describe, expect, it } from "vitest";
import { quoteAnswerSchema, quoteDate, quoteSnapshot, quoteSnapshotSchema } from "@/lib/quotes/snapshot";
import { quoteSmsBody } from "@/lib/quotes/sms";

const base = {
  shop: {
    name: "Demo Signs",
    address: "1 Main St",
    taxName: "GST",
    currency: "AUD",
    units: "mm" as const,
    depositPercent: 50,
  },
  job: { number: "J-2026-0001", title: "Shopfront signs" },
  customer: { name: "Bean There Cafe", contactName: "Sam", siteAddress: null },
  lines: [
    {
      sign_type: "Fascia",
      width_mm: 2400,
      height_mm: 600,
      qty: 2,
      material_name: "ACM 3 mm white",
    },
  ],
  totals: {
    materialCostMinor: 20000,
    markupMinor: 8000,
    labourMinor: 13620,
    subtotalMinor: 41620,
    taxMinor: 4162,
    totalMinor: 45782,
  },
  taxRate: 10,
  date: "14 Dec 2026",
};

describe("quote snapshot", () => {
  it("freezes the lines and formatted totals, with a 50% deposit of $457.82 = $228.91", () => {
    const s = quoteSnapshot(base);
    expect(s.lines).toEqual([
      {
        signType: "Fascia",
        size: "2400 mm × 600 mm",
        qty: 2,
        material: "ACM 3 mm white",
      },
    ]);
    expect(s.totals).toEqual({
      subtotal: "$416.20",
      tax: "$41.62",
      total: "$457.82",
      taxLabel: "GST (10%)",
    });
    expect(s.deposit).toEqual({ amount: "$228.91", percent: 50 });
    expect(s.totalMinor).toBe(45782);
    expect(quoteSnapshotSchema.safeParse(s).success).toBe(true);
  });

  it("has no deposit when the shop doesn't ask for one", () => {
    expect(quoteSnapshot({ ...base, shop: { ...base.shop, depositPercent: 0 } }).deposit).toBeNull();
  });

  it("refuses a broken snapshot", () => {
    expect(quoteSnapshotSchema.safeParse({ ...quoteSnapshot(base), lines: [] }).success).toBe(false);
    expect(quoteSnapshotSchema.safeParse(null).success).toBe(false);
  });

  it("prints the date in Brisbane time", () => {
    expect(quoteDate(new Date("2026-12-14T15:00:00Z"))).toBe("15 Dec 2026");
  });
});

describe("quote answer", () => {
  it("accepting needs a real name", () => {
    expect(quoteAnswerSchema.safeParse({ accept: true, name: "Sam Lee" }).success).toBe(true);
    expect(quoteAnswerSchema.safeParse({ accept: true, name: " 1 " }).success).toBe(false);
  });
  it("declining needs a reason", () => {
    const r = quoteAnswerSchema.safeParse({
      accept: false,
      name: "Sam Lee",
      comment: "  ",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.message).toBe("Tell the sign shop why, so they can help.");
    expect(
      quoteAnswerSchema.safeParse({
        accept: false,
        name: "Sam Lee",
        comment: "Too dear",
      }).success,
    ).toBe(true);
  });
});

describe("quote text message", () => {
  it("greets by first name and includes the link", () => {
    expect(
      quoteSmsBody({
        contactName: "Sam Lee",
        jobTitle: " Fascia ",
        link: "https://x.test/q/abc",
        shopName: "Demo Signs",
      }),
    ).toBe("Hi Sam, your quote for Fascia is ready: https://x.test/q/abc\nFrom Demo Signs");
    expect(
      quoteSmsBody({
        contactName: null,
        jobTitle: "Fascia",
        link: "L",
        shopName: "S",
      }),
    ).toMatch(/^Hi there,/);
  });
});
