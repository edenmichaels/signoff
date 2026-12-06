import { describe, expect, it } from "vitest";
import { JOB_STATUSES, canMoveJob, allowedNextStatuses } from "@/lib/jobs/status";

describe("job status moves", () => {
  it("lists the board columns in order", () => {
    expect(JOB_STATUSES).toEqual([
      "enquiry",
      "quoted",
      "proofing",
      "approved",
      "in_production",
      "installed",
      "invoiced",
      "cancelled",
    ]);
  });

  it("allows moving one step forward or back", () => {
    expect(canMoveJob("enquiry", "quoted").ok).toBe(true);
    expect(canMoveJob("quoted", "enquiry").ok).toBe(true);
    expect(canMoveJob("in_production", "installed").ok).toBe(true);
    expect(canMoveJob("installed", "invoiced").ok).toBe(true);
  });

  it("lets an enquiry skip straight to proofing (quote later)", () => {
    expect(canMoveJob("enquiry", "proofing").ok).toBe(true);
  });

  it("refuses big jumps", () => {
    const result = canMoveJob("enquiry", "invoiced");
    expect(result.ok).toBe(false);
  });

  it("a job can't move to Approved without an approved proof", () => {
    const blocked = canMoveJob("proofing", "approved", { hasApprovedProof: false });
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.reason).toMatch(/approved proof/i);
    expect(canMoveJob("proofing", "approved", { hasApprovedProof: true }).ok).toBe(true);
  });

  it("any open job can be cancelled, and a cancelled job can be reopened as an enquiry", () => {
    for (const s of JOB_STATUSES.filter((s) => s !== "cancelled" && s !== "invoiced")) {
      expect(canMoveJob(s, "cancelled").ok).toBe(true);
    }
    expect(canMoveJob("cancelled", "enquiry").ok).toBe(true);
    expect(canMoveJob("invoiced", "cancelled").ok).toBe(false);
  });

  it("moving to the same column is not a move", () => {
    expect(canMoveJob("quoted", "quoted").ok).toBe(false);
  });

  it("lists where a job can go next", () => {
    expect(allowedNextStatuses("proofing")).toEqual(["quoted", "approved", "cancelled"]);
  });
});
