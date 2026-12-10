import { describe, expect, it } from "vitest";
import { needsChasing, type ChaseJob, type ChaseLink } from "@/lib/jobs/chasing";

const now = new Date("2026-12-10T00:00:00Z");

const job = (id: string, status: ChaseJob["status"], statusSince: string): ChaseJob => ({
  id,
  jobNumber: `J-2026-${id}`,
  title: `Sign ${id}`,
  customerName: "Sam's Cafe",
  status,
  statusSince,
});

const link = (jobId: string, createdAt: string, extra: Partial<ChaseLink> = {}): ChaseLink => ({
  jobId,
  revision: "B",
  createdAt,
  expiresAt: "2026-12-30T00:00:00Z",
  revoked: false,
  proofStatus: "sent",
  firstViewedAt: null,
  ...extra,
});

describe("needs chasing", () => {
  it("lists a job left in Quoted for 7 days or more", () => {
    const rows = needsChasing([job("0001", "quoted", "2026-12-01T00:00:00Z")], [], now);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ jobId: "0001", jobNumber: "J-2026-0001", customerName: "Sam's Cafe", reason: "Quoted 9 days ago, no answer yet" });
  });

  it("leaves out a job quoted less than 7 days ago", () => {
    expect(needsChasing([job("0001", "quoted", "2026-12-03T00:00:01Z")], [], now)).toEqual([]);
    expect(needsChasing([job("0001", "quoted", "2026-12-03T00:00:00Z")], [], now)[0].reason).toBe("Quoted 7 days ago, no answer yet");
  });

  it("lists a proof sent 3+ days ago that the customer hasn't opened", () => {
    const rows = needsChasing([job("0002", "proofing", "2026-12-06T00:00:00Z")], [link("0002", "2026-12-06T00:00:00Z")], now);
    expect(rows.map((r) => r.reason)).toEqual(["Proof Rev B sent 4 days ago, not opened"]);
  });

  it("says when an unanswered proof was opened", () => {
    const rows = needsChasing(
      [job("0002", "proofing", "2026-12-05T00:00:00Z")],
      [link("0002", "2026-12-05T00:00:00Z", { firstViewedAt: "2026-12-07T02:00:00Z" })],
      now,
    );
    expect(rows[0].reason).toBe("Proof Rev B opened 2 days ago, no answer");
    const sameDay = needsChasing(
      [job("0002", "proofing", "2026-12-05T00:00:00Z")],
      [link("0002", "2026-12-05T00:00:00Z", { firstViewedAt: "2026-12-09T20:00:00Z" })],
      now,
    );
    expect(sameDay[0].reason).toBe("Proof Rev B opened today, no answer");
  });

  it("waits 3 days after sending, even if the customer opened it straight away", () => {
    const rows = needsChasing(
      [job("0002", "proofing", "2026-12-08T00:00:00Z")],
      [link("0002", "2026-12-08T00:00:00Z", { firstViewedAt: "2026-12-08T01:00:00Z" })],
      now,
    );
    expect(rows).toEqual([]);
  });

  it("ignores answered, replaced, revoked and expired links", () => {
    const j = [job("0002", "proofing", "2026-12-01T00:00:00Z")];
    for (const extra of [
      { proofStatus: "approved" },
      { proofStatus: "changes_requested" },
      { proofStatus: "superseded" },
      { revoked: true },
      { expiresAt: "2026-12-09T00:00:00Z" },
    ]) {
      expect(needsChasing(j, [link("0002", "2026-12-01T00:00:00Z", extra)], now)).toEqual([]);
    }
  });

  it("ignores finished and cancelled jobs", () => {
    const jobs = (["installed", "invoiced", "cancelled"] as const).map((s, i) => job(`000${i}`, s, "2026-11-01T00:00:00Z"));
    expect(needsChasing(jobs, jobs.map((j) => link(j.id, "2026-11-20T00:00:00Z")), now)).toEqual([]);
  });

  it("gives one row per job, using the longest wait", () => {
    const rows = needsChasing(
      [job("0003", "quoted", "2026-12-02T00:00:00Z")],
      [link("0003", "2026-11-30T00:00:00Z", { revision: "A" }), link("0003", "2026-12-06T00:00:00Z")],
      now,
    );
    expect(rows.map((r) => r.reason)).toEqual(["Proof Rev A sent 10 days ago, not opened"]);
  });

  it("sorts the oldest wait first", () => {
    const rows = needsChasing(
      [job("0001", "quoted", "2026-12-02T00:00:00Z"), job("0002", "proofing", "2026-12-01T00:00:00Z"), job("0003", "quoted", "2026-11-25T00:00:00Z")],
      [link("0002", "2026-12-05T00:00:00Z")],
      now,
    );
    expect(rows.map((r) => r.jobId)).toEqual(["0003", "0001", "0002"]);
    expect(rows[0].reason).toBe("Quoted 15 days ago, no answer yet");
  });
});
