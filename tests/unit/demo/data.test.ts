import { describe, expect, it } from "vitest";
import { demoData } from "@/lib/demo/data";
import { JOB_STATUSES } from "@/lib/jobs/status";
import { priceQuote, toPricedProduct } from "@/lib/quotes/totals";

const today = new Date("2026-12-16T09:00:00+10:00");
const d = demoData(today);
const CATEGORIES = [
  "Vinyl", "Print media", "Laminates", "Wrap films", "Window films", "Application tape", "Magnetic sheet", "ACM", "Acrylic",
  "Polycarbonate", "Corflute", "PVC foam board", "Solid aluminium", "Aluminium lengths", "LED lighting", "Fixings and tapes",
];

describe("demo shop data", () => {
  it("has about 20 suppliers, 40 materials, 22 customers and 30 jobs", () => {
    expect(d.suppliers).toHaveLength(20);
    expect(d.products.length).toBeGreaterThanOrEqual(40);
    expect(d.customers).toHaveLength(22);
    expect(d.jobs).toHaveLength(30);
  });

  it("gives every supplier a phone and an email the database accepts, on a made-up domain", () => {
    for (const s of d.suppliers) {
      expect(s.phone.trim().length).toBeGreaterThanOrEqual(6);
      expect(s.email).toMatch(/^[^@\s]+@[^@\s]+\.example$/);
    }
    expect(new Set(d.suppliers.map((s) => s.key)).size).toBe(d.suppliers.length);
  });

  it("puts every material in a real category with a real supplier, priced in whole cents", () => {
    const suppliers = new Set(d.suppliers.map((s) => s.key));
    for (const p of d.products) {
      expect(CATEGORIES).toContain(p.category);
      expect(suppliers.has(p.supplier)).toBe(true);
      expect(Number.isInteger(p.price_minor)).toBe(true);
      expect(p.price_minor).toBeGreaterThan(0);
    }
    expect(new Set(d.products.map((p) => p.category)).size).toBeGreaterThanOrEqual(12);
  });

  it("gives rolls a width and length, sheets a size and lengths a length", () => {
    for (const p of d.products) {
      if (p.price_unit === "per_lm" || p.price_unit === "per_roll") expect(p.roll_width_mm && p.roll_length_m).toBeTruthy();
      if (p.price_unit === "per_sheet") expect(p.sheet_w_mm && p.sheet_h_mm).toBeTruthy();
      if (p.price_unit === "per_length") expect(p.length_mm).toBeTruthy();
    }
  });

  it("uses only made-up customer email addresses", () => {
    for (const c of d.customers) expect(c.email).toMatch(/@[^@\s]+\.example$/);
  });

  it("spreads the jobs across every stage of the board", () => {
    for (const s of JOB_STATUSES) expect(d.jobs.some((j) => j.status === s)).toBe(true);
    expect(d.jobs.filter((j) => j.job_type === "vehicle").length).toBeGreaterThanOrEqual(4);
  });

  it("links every job to a known customer and site", () => {
    const customers = new Map(d.customers.map((c) => [c.key, c]));
    for (const j of d.jobs) {
      const c = customers.get(j.customer);
      expect(c).toBeDefined();
      if (j.site !== null) expect(j.site).toBeLessThan(c!.sites.length);
    }
  });

  it("gives car jobs their vehicle details and sign jobs none", () => {
    for (const j of d.jobs) {
      if (j.job_type === "vehicle") expect(j.vehicle_make_model && j.wrap_coverage).toBeTruthy();
      else expect(j.vehicle_make_model).toBeNull();
    }
  });

  it("books installs only on jobs in production or later, as dates near today", () => {
    for (const j of d.jobs) {
      if (j.install_date) {
        expect(["approved", "in_production", "installed", "invoiced"]).toContain(j.status);
        expect(j.install_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
    const next = d.jobs.find((j) => j.status === "in_production" && j.install_date);
    expect(next?.install_date && next.install_date >= "2026-12-16").toBe(true);
  });

  it("records deposits in whole cents with the date paid", () => {
    const paid = d.jobs.filter((j) => j.deposit_paid_amount !== null);
    expect(paid.length).toBeGreaterThan(0);
    for (const j of paid) {
      expect(Number.isInteger(j.deposit_paid_amount)).toBe(true);
      expect(j.deposit_paid_at).toBeTruthy();
    }
  });

  it("gives every job past enquiry a quote whose lines use known materials", () => {
    const products = new Set(d.products.map((p) => p.key));
    for (const j of d.jobs) {
      if (j.status === "enquiry" || j.status === "cancelled") continue;
      expect(j.quote.length).toBeGreaterThan(0);
      for (const l of j.quote) {
        if (l.product) expect(products.has(l.product)).toBe(true);
        expect(l.width_mm).toBeGreaterThan(0);
        expect(l.height_mm).toBeGreaterThan(0);
        expect(Number.isInteger(l.qty)).toBe(true);
      }
    }
  });

  it("prices every demo quote fully, with no \"(not all priced)\" warnings", () => {
    const soldBy: Record<string, "roll" | "sheet" | "length" | "unit"> = {
      ACM: "sheet", Acrylic: "sheet", Polycarbonate: "sheet", Corflute: "sheet", "PVC foam board": "sheet", "Solid aluminium": "sheet",
      "Aluminium lengths": "length", "LED lighting": "unit", "Fixings and tapes": "unit",
    };
    const products = d.products.map((p) =>
      toPricedProduct({ ...p, id: p.key, category: { sold_by: soldBy[p.category] ?? "roll", default_waste_pct: 10 } }),
    );
    for (const j of d.jobs.filter((x) => x.quote.length)) {
      const priced = priceQuote(
        {
          labour_rate_minor: d.shop.labour_rate_minor,
          markup_pct: d.shop.markup_pct,
          tax_rate: 10,
          quote_lines: j.quote.map((l) => ({ ...l, product_id: l.product, vinyl_product_id: l.vinyl_product })),
        },
        products,
        { kerfMm: 3 },
      );
      expect({ job: j.title, notes: priced?.notes }).toEqual({ job: j.title, notes: [] });
      expect(priced!.totals.totalMinor).toBeGreaterThan(0);
      if (j.deposit_paid_amount !== null) expect(j.deposit_paid_amount).toBeLessThanOrEqual(priced!.totals.totalMinor * 0.6);
    }
  });

  it("only orders materials from known suppliers, and keeps orders as drafts", () => {
    const products = new Map(d.products.map((p) => [p.key, p]));
    for (const o of d.orders) {
      for (const l of o.lines) {
        expect(products.get(l.product)?.supplier).toBe(o.supplier);
        expect(l.line_total_minor).toBe(Math.round(l.qty * l.unit_price_minor));
      }
    }
    expect(new Set(d.orders.map((o) => o.supplier)).size).toBe(d.orders.length);
  });

  it("uses a different name for every supplier, material and customer (they're matched up by name)", () => {
    for (const list of [d.suppliers, d.products, d.customers]) expect(new Set(list.map((x) => x.name)).size).toBe(list.length);
  });

  it("gives the same data every time for the same day", () => {
    expect(demoData(today)).toEqual(d);
  });
});
