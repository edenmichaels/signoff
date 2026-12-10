import { describe, expect, it } from "vitest";
import { JOB_STEPS, jobProgress, progressSummary } from "@/lib/jobs/steps";

describe("jobProgress", () => {
  it("has the 7 steps from Enquiry to Invoiced", () => {
    expect(JOB_STEPS).toEqual(["enquiry", "quoted", "proofing", "approved", "in_production", "installed", "invoiced"]);
  });

  it("marks earlier steps done, the job's step current and later steps to do", () => {
    const p = jobProgress("approved");
    if (p.cancelled) throw new Error("expected a step");
    expect(p.current).toBe(4);
    expect(p.total).toBe(7);
    expect(p.steps.map((s) => s.state)).toEqual(["done", "done", "done", "current", "todo", "todo", "todo"]);
    expect(p.steps[4].label).toBe("In production");
  });

  it("puts a new enquiry on step 1 with nothing done", () => {
    const p = jobProgress("enquiry");
    if (p.cancelled) throw new Error("expected a step");
    expect(p.current).toBe(1);
    expect(p.steps.filter((s) => s.state === "done")).toHaveLength(0);
  });

  it("puts an invoiced job on the last step", () => {
    const p = jobProgress("invoiced");
    if (p.cancelled) throw new Error("expected a step");
    expect(p.current).toBe(7);
    expect(p.steps.filter((s) => s.state === "done")).toHaveLength(6);
  });

  it("gives a cancelled job no step", () => {
    expect(jobProgress("cancelled")).toEqual({ cancelled: true });
  });
});

describe("progressSummary", () => {
  it("reads as a short line for phones", () => {
    expect(progressSummary("approved")).toBe("Step 4 of 7: Approved");
    expect(progressSummary("in_production")).toBe("Step 5 of 7: In production");
    expect(progressSummary("cancelled")).toBe("Cancelled");
  });
});
