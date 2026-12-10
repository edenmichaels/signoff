import { describe, expect, it } from "vitest";
import { isQuietWeek, MAX_ROWS_PER_SECTION, shortDay, weeklyBuckets, weeklySummaryEmail, type WeeklyJob } from "@/lib/email/weekly-summary";

// Monday 14 Dec 2026 in Brisbane.
const today = "2026-12-14";

function job(over: Partial<WeeklyJob> & { id: string }): WeeklyJob {
  return {
    jobNumber: `J-2026-${over.id.padStart(4, "0")}`,
    title: "Shopfront fascia",
    customerName: "Bean There Cafe",
    status: "in_production",
    dueDate: null,
    proofSent: false,
    waitingForDeposit: false,
    ...over,
  };
}

describe("weeklyBuckets", () => {
  it("splits overdue from due this week (Monday to Sunday), soonest first", () => {
    const b = weeklyBuckets(
      [
        job({ id: "1", dueDate: "2026-12-20" }),
        job({ id: "2", dueDate: "2026-12-14" }),
        job({ id: "3", dueDate: "2026-12-21" }),
        job({ id: "4", dueDate: "2026-12-10" }),
        job({ id: "5", dueDate: "2026-12-13" }),
      ],
      today,
    );
    expect(b.dueThisWeek.map((r) => r.id)).toEqual(["2", "1"]);
    expect(b.dueThisWeek[0].note).toBe("Due Mon 14 Dec");
    expect(b.overdue.map((r) => r.id)).toEqual(["4", "5"]);
    expect(b.overdue[0].note).toBe("Was due Thu 10 Dec");
  });

  it("leaves out installed, invoiced and cancelled jobs everywhere", () => {
    const done = (["installed", "invoiced", "cancelled"] as const).map((status, i) =>
      job({ id: String(i + 1), status, dueDate: "2026-12-01", proofSent: true, waitingForDeposit: true }),
    );
    expect(isQuietWeek(weeklyBuckets(done, today))).toBe(true);
  });

  it("lists quoted jobs and sent proofs as waiting on customers", () => {
    const b = weeklyBuckets(
      [job({ id: "2", status: "proofing", proofSent: true }), job({ id: "1", status: "quoted" }), job({ id: "3", status: "proofing" })],
      today,
    );
    expect(b.waitingOnCustomers.map((r) => [r.id, r.note])).toEqual([
      ["1", "Quote sent, no answer yet"],
      ["2", "Proof sent, no answer yet"],
    ]);
  });

  it("lists unpaid deposits", () => {
    const b = weeklyBuckets([job({ id: "1", status: "approved", waitingForDeposit: true }), job({ id: "2" })], today);
    expect(b.depositsUnpaid.map((r) => r.id)).toEqual(["1"]);
    expect(isQuietWeek(b)).toBe(false);
  });
});

describe("weeklySummaryEmail", () => {
  const buckets = weeklyBuckets(
    [
      job({ id: "1", dueDate: "2026-12-16" }),
      job({ id: "2", dueDate: "2026-12-11" }),
      job({ id: "3", status: "quoted", title: "A-frame <b>" }),
      job({ id: "4", status: "approved", waitingForDeposit: true }),
    ],
    today,
  );
  const e = weeklySummaryEmail({ shopName: "Demo Signs", baseUrl: "https://example.test", today, buckets });

  it("has counts in the subject and every section in text and HTML", () => {
    expect(e.subject).toBe("What's on this week: 1 due, 1 overdue (Demo Signs)");
    for (const part of ["Overdue (1)", "Due this week (1)", "Waiting on customers (1)", "Deposits not paid (1)", "Mon 14 Dec"]) {
      expect(e.text.toLowerCase()).toContain(part.toLowerCase());
      expect(e.html).toContain(part);
    }
  });

  it("links to the board and to each job", () => {
    expect(e.text).toContain("https://example.test/jobs");
    expect(e.html).toContain('href="https://example.test/jobs"');
    expect(e.html).toContain('href="https://example.test/jobs/4"');
  });

  it("escapes typed text in the HTML", () => {
    expect(e.html).not.toContain("<b>");
    expect(e.html).toContain("A-frame &lt;b&gt;");
  });

  it("says when a section is empty and caps long lists", () => {
    const many = weeklyBuckets(
      Array.from({ length: MAX_ROWS_PER_SECTION + 3 }, (_, i) => job({ id: String(i + 1), dueDate: "2026-12-01" })),
      today,
    );
    const big = weeklySummaryEmail({ shopName: "Demo Signs", baseUrl: "https://example.test", today, buckets: many });
    expect(big.text).toContain("Nothing due this week.");
    expect(big.text).toContain("and 3 more jobs on the board");
    expect(big.html).toContain("and 3 more jobs on the board");
  });
});

describe("shortDay", () => {
  it("formats a date as weekday, day and month", () => {
    expect(shortDay("2026-12-20")).toBe("Sun 20 Dec");
  });
});
