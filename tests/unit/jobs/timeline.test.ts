import { describe, expect, it } from "vitest";
import { buildTimeline, formatTimelineWhen, timelineAccess, type TimelineSource } from "@/lib/jobs/timeline";

const all = { money: true, customer: true, orders: true };

// Times in UTC; Brisbane is UTC+10 all year.
const source: TimelineSource = {
  job: { createdAt: "2026-12-01T00:00:00Z", depositPaidAt: "2026-12-09T01:00:00Z", depositPaidMinor: 50000 },
  quote: { createdAt: "2026-12-01T01:00:00Z" },
  proofs: [
    { id: "a", revision: "A", status: "superseded", createdAt: "2026-12-02T00:00:00Z", updatedAt: "2026-12-05T00:00:00Z", sentAt: ["2026-12-03T00:00:00Z"] },
    { id: "b", revision: "B", status: "approved", createdAt: "2026-12-04T23:00:00Z", updatedAt: "2026-12-08T04:14:00Z", sentAt: ["2026-12-06T00:00:00Z", "2026-12-05T00:00:00Z"] },
  ],
  approvals: [
    { id: "v1", revision: "A", action: "viewed", customerName: null, comment: null, at: "2026-12-03T02:00:00Z" },
    { id: "v2", revision: "A", action: "viewed", customerName: null, comment: null, at: "2026-12-03T01:00:00Z" },
    { id: "v3", revision: "A", action: "viewed", customerName: null, comment: null, at: "2026-12-03T05:00:00Z" },
    { id: "c1", revision: "A", action: "changes_requested", customerName: "Jane Citizen", comment: "Bigger logo please", at: "2026-12-04T00:00:00Z" },
    { id: "ok", revision: "B", action: "approved", customerName: "Jane Citizen", comment: null, at: "2026-12-08T04:14:00Z" },
  ],
  orders: [
    { id: "o1", supplier: "Signwarehouse", madeAt: "2026-12-08T05:00:00Z", sentAt: "2026-12-08T06:00:00Z", sentVia: "email", receivedAt: "2026-12-10T00:00:00Z" },
    { id: "o2", supplier: "Vinyl Co", madeAt: "2026-12-08T05:30:00Z", sentAt: null, sentVia: null, receivedAt: null },
  ],
};

describe("buildTimeline", () => {
  it("lists everything newest first with a plain sentence each", () => {
    expect(buildTimeline(source, all, "AUD").map((e) => e.text)).toEqual([
      "Order from Signwarehouse arrived",
      "Deposit paid ($500.00)",
      "Order emailed to Signwarehouse",
      "Materials put on an order with Vinyl Co",
      "Materials put on an order with Signwarehouse",
      "Rev B approved by Jane Citizen",
      "Rev B sent again to the customer",
      "Rev B sent to the customer",
      "Rev A replaced by a newer revision",
      "Rev B started",
      "Changes asked for on Rev A by Jane Citizen",
      "Customer opened Rev A (3 times in all)",
      "Rev A sent to the customer",
      "Rev A started",
      "Quote started",
      "Job created",
    ]);
  });

  it("keeps the customer's comment with their change request", () => {
    const changes = buildTimeline(source, all, "AUD").find((e) => e.kind === "changes_requested");
    expect(changes?.comment).toBe("Bigger logo please");
  });

  it("counts views as one line at the first open", () => {
    const viewed = buildTimeline(source, all, "AUD").filter((e) => e.kind === "proof_viewed");
    expect(viewed).toHaveLength(1);
    expect(viewed[0].at).toBe("2026-12-03T01:00:00Z");
    const once = buildTimeline({ ...source, approvals: [source.approvals[0]] }, all, "AUD");
    expect(once.find((e) => e.kind === "proof_viewed")?.text).toBe("Customer opened Rev A");
  });

  it("puts the later step on top when two happen at the same moment", () => {
    const same: TimelineSource = {
      ...source,
      proofs: [{ ...source.proofs[0], updatedAt: "2026-12-08T04:14:00Z" }, source.proofs[1]],
    };
    const texts = buildTimeline(same, all, "AUD").map((e) => e.text);
    expect(texts.indexOf("Rev B approved by Jane Citizen")).toBeLessThan(texts.indexOf("Rev A replaced by a newer revision"));
  });

  it("says when an order was phoned through", () => {
    const phoned = { ...source, orders: [{ ...source.orders[0], sentVia: "phone" as const }] };
    expect(buildTimeline(phoned, all, "AUD").map((e) => e.text)).toContain("Order phoned through to Signwarehouse");
  });

  it("leaves the deposit amount off when none was stored", () => {
    const noAmount = { ...source, job: { ...source.job, depositPaidMinor: null } };
    expect(buildTimeline(noAmount, all, "AUD").map((e) => e.text)).toContain("Deposit paid");
  });

  it("shows installers no money, orders, views, sends, names or comments", () => {
    const events = buildTimeline(source, timelineAccess("installer"), "AUD");
    expect(events.map((e) => e.text)).toEqual([
      "Rev B approved",
      "Rev A replaced by a newer revision",
      "Rev B started",
      "Changes asked for on Rev A",
      "Rev A started",
      "Job created",
    ]);
    expect(events.every((e) => e.comment === null)).toBe(true);
    expect(events.some((e) => e.text.includes("$"))).toBe(false);
  });

  it("shows designers the customer's answers but no money or orders", () => {
    const kinds = new Set(buildTimeline(source, timelineAccess("designer"), "AUD").map((e) => e.kind));
    expect(kinds.has("changes_requested")).toBe(true);
    expect(kinds.has("proof_viewed")).toBe(true);
    for (const k of ["quote_started", "deposit_paid", "order_made", "order_sent", "order_arrived"] as const) expect(kinds.has(k)).toBe(false);
  });

  it("gives owners and office staff everything", () => {
    expect(timelineAccess("owner")).toEqual(all);
    expect(timelineAccess("office")).toEqual(all);
  });

  it("works for a brand new job", () => {
    const fresh: TimelineSource = { job: { createdAt: "2026-12-11T00:00:00Z", depositPaidAt: null, depositPaidMinor: null }, quote: null, proofs: [], approvals: [], orders: [] };
    expect(buildTimeline(fresh, all, "AUD").map((e) => e.text)).toEqual(["Job created"]);
  });
});

describe("formatTimelineWhen", () => {
  it("shows Brisbane day, date and time", () => {
    expect(formatTimelineWhen("2026-12-08T04:14:00Z")).toBe("Tue 8 Dec, 2:14 pm");
    expect(formatTimelineWhen("2026-12-10T14:05:00Z")).toBe("Fri 11 Dec, 12:05 am");
  });
});
