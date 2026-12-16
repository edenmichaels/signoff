import { describe, expect, it } from "vitest";
import { shopColoursSchema, shopSettingsSchema } from "@/lib/shops/schema";
import { customerSchema, siteSchema } from "@/lib/customers/schema";
import { jobSchema } from "@/lib/jobs/schema";
import { inviteSchema } from "@/lib/shops/schema";

const goodShop = {
  name: "Demo Signs",
  address: "1 Main St, Brisbane QLD",
  currency: "aud",
  tax_name: "GST",
  tax_rate: "10",
  units: "mm",
  approval_expiry_days: "14",
  approval_reminder_days: "3",
  proof_disclaimer: "Colours on screen are approximate.",
};

describe("shop settings", () => {
  it("reminder days can be 0 (off) up to 60", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, approval_reminder_days: "0" }).success).toBe(true);
    expect(shopSettingsSchema.safeParse({ ...goodShop, approval_reminder_days: "-1" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, approval_reminder_days: "61" }).success).toBe(false);
  });

  it("accepts good settings and tidies them", () => {
    const r = shopSettingsSchema.parse(goodShop);
    expect(r.currency).toBe("AUD");
    expect(r.tax_rate).toBe(10);
    expect(r.approval_expiry_days).toBe(14);
  });

  it("needs a name", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, name: " " }).success).toBe(false);
  });

  it("needs a 3-letter currency code", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, currency: "dollars" }).success).toBe(false);
  });

  it("keeps tax between 0 and 100%", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, tax_rate: "-1" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, tax_rate: "101" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, tax_rate: "0" }).success).toBe(true);
  });

  it("only allows mm or inches", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, units: "cm" }).success).toBe(false);
  });

  it("labour rate is typed in dollars and saved in cents", () => {
    expect(shopSettingsSchema.parse({ ...goodShop, labour_rate: "85" }).labour_rate).toBe(8500);
    expect(shopSettingsSchema.parse({ ...goodShop, labour_rate: "$92.50" }).labour_rate).toBe(9250);
    expect(shopSettingsSchema.parse(goodShop).labour_rate).toBe(0);
    const bad = shopSettingsSchema.safeParse({ ...goodShop, labour_rate: "eighty" });
    expect(bad.success ? null : bad.error.issues[0].message).toBe("Enter the hourly rate like 85.00.");
  });

  it("markup on materials is 0 to 500%", () => {
    expect(shopSettingsSchema.parse({ ...goodShop, markup_pct: "40" }).markup_pct).toBe(40);
    expect(shopSettingsSchema.parse(goodShop).markup_pct).toBe(0);
    expect(shopSettingsSchema.safeParse({ ...goodShop, markup_pct: "-5" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, markup_pct: "501" }).success).toBe(false);
  });

  it("deposit is a whole number from 0 (none) to 100%", () => {
    expect(shopSettingsSchema.parse({ ...goodShop, deposit_percent: "50" }).deposit_percent).toBe(50);
    expect(shopSettingsSchema.parse({ ...goodShop, deposit_percent: "100" }).deposit_percent).toBe(100);
    expect(shopSettingsSchema.parse(goodShop).deposit_percent).toBe(0);
    expect(shopSettingsSchema.safeParse({ ...goodShop, deposit_percent: "-1" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, deposit_percent: "101" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, deposit_percent: "33.5" }).success).toBe(false);
  });

  it("keeps link expiry between 1 and 365 days", () => {
    expect(shopSettingsSchema.safeParse({ ...goodShop, approval_expiry_days: "0" }).success).toBe(false);
    expect(shopSettingsSchema.safeParse({ ...goodShop, approval_expiry_days: "400" }).success).toBe(false);
  });
});

describe("invites", () => {
  it("needs an email and a real role", () => {
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "office" }).success).toBe(true);
    expect(inviteSchema.safeParse({ email: "a@b.co", role: "boss" }).success).toBe(false);
    expect(inviteSchema.safeParse({ email: "nope", role: "office" }).success).toBe(false);
  });
});

describe("customers and sites", () => {
  it("needs a customer name; email is optional but must be valid", () => {
    expect(customerSchema.safeParse({ name: "Acme Cafe" }).success).toBe(true);
    expect(customerSchema.safeParse({ name: "" }).success).toBe(false);
    expect(customerSchema.safeParse({ name: "Acme", email: "bad" }).success).toBe(false);
    expect(customerSchema.parse({ name: "Acme", email: "" }).email).toBeNull();
  });

  it("needs a site address", () => {
    expect(siteSchema.safeParse({ address: "" }).success).toBe(false);
    expect(siteSchema.safeParse({ address: "5 Shop Rd" }).success).toBe(true);
  });
});

describe("jobs", () => {
  const id = "4f1c2d3e-1111-4222-8333-444455556666";
  it("needs a title and a customer", () => {
    expect(jobSchema.safeParse({ title: "Shopfront fascia", customer_id: id }).success).toBe(true);
    expect(jobSchema.safeParse({ title: "", customer_id: id }).success).toBe(false);
    expect(jobSchema.safeParse({ title: "Fascia", customer_id: "x" }).success).toBe(false);
  });

  it("treats blank optional fields as empty", () => {
    const r = jobSchema.parse({ title: "Fascia", customer_id: id, site_id: "", due_date: "" });
    expect(r.site_id).toBeNull();
    expect(r.due_date).toBeNull();
  });

  it("checks the due date is a real date", () => {
    expect(jobSchema.safeParse({ title: "F", customer_id: id, due_date: "2026-02-31" }).success).toBe(false);
    expect(jobSchema.parse({ title: "F", customer_id: id, due_date: "2026-12-24" }).due_date).toBe("2026-12-24");
  });
});

describe("job site conditions", () => {
  const id = "0f3a9c1e-2b44-4c55-8d66-77e8f9a0b1c2";
  it("treats jobs as outdoors and flat unless told otherwise", () => {
    const r = jobSchema.parse({ title: "Fascia", customer_id: id });
    expect(r.is_outdoor).toBe(true);
    expect(r.is_curved).toBe(false);
  });
  it("reads indoor and curved", () => {
    const r = jobSchema.parse({ title: "Van wrap", customer_id: id, is_outdoor: "indoor", is_curved: "yes" });
    expect(r.is_outdoor).toBe(false);
    expect(r.is_curved).toBe(true);
  });
});

describe("job type", () => {
  const id = "0f3a9c1e-2b44-4c55-8d66-77e8f9a0b1c2";
  const car = {
    title: "HiAce half wrap",
    customer_id: id,
    job_type: "vehicle",
    vehicle_make_model: " Toyota HiAce 2022 ",
    vehicle_colour: "White",
    vehicle_rego: "123ABC",
    wrap_coverage: "half",
  };
  it("is a sign job when no type is given, like every older job", () => {
    expect(jobSchema.parse({ title: "Fascia", customer_id: id }).job_type).toBe("sign");
  });
  it("keeps the vehicle details on a car job", () => {
    const r = jobSchema.parse(car);
    expect(r).toMatchObject({ job_type: "vehicle", vehicle_make_model: "Toyota HiAce 2022", vehicle_colour: "White", vehicle_rego: "123ABC", wrap_coverage: "half" });
  });
  it("drops vehicle details from a sign job", () => {
    const r = jobSchema.parse({ ...car, job_type: "sign" });
    expect(r).toMatchObject({ vehicle_make_model: null, vehicle_colour: null, vehicle_rego: null, wrap_coverage: null });
  });
  it("treats blank vehicle details as empty", () => {
    const r = jobSchema.parse({ ...car, vehicle_colour: "", vehicle_rego: "", wrap_coverage: "" });
    expect(r).toMatchObject({ vehicle_colour: null, vehicle_rego: null, wrap_coverage: null });
  });
  it("rejects an unknown type, coverage or an over-long rego", () => {
    expect(jobSchema.safeParse({ ...car, job_type: "boat" }).success).toBe(false);
    expect(jobSchema.safeParse({ ...car, wrap_coverage: "quarter" }).success).toBe(false);
    expect(jobSchema.safeParse({ ...car, vehicle_rego: "X".repeat(21) }).success).toBe(false);
  });
});

describe("company colours", () => {
  it("stores typed colours as lowercase #rrggbb and blank as SignOff's own", () => {
    expect(shopColoursSchema.parse({ brand_color: "#14213D", highlight_color: "ffd166" })).toEqual({ brand_color: "#14213d", highlight_color: "#ffd166" });
    expect(shopColoursSchema.parse({ brand_color: "", highlight_color: "" })).toEqual({ brand_color: null, highlight_color: null });
  });
  it("explains a colour it can't read", () => {
    const r = shopColoursSchema.safeParse({ brand_color: "navy blue", highlight_color: "" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toMatch(/#/);
  });
});
